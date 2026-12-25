#!/usr/bin/env bash
# Build and validate a signed, installable OpenUltron Android APK (arm64-v8a).
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODE="${1:---release}"

echo "==> [1/4] Validating frontend TypeScript, tests, and building Android WebView assets..."
cd "${ROOT_DIR}/frontend"
if [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund
fi
npx tsc --noEmit
npm test
npm run build:tauri

echo "==> [2/4] Checking native Android ARM64 build prerequisites..."
missing=()
if ! command -v java >/dev/null 2>&1; then
  missing+=("JDK 21+ (java — required by AGP 9.3.1 / Gradle 9.6.1)")
fi
if ! command -v cargo >/dev/null 2>&1; then
  missing+=("Rust toolchain (cargo / rustup with target aarch64-linux-android)")
fi
if [ -z "${ANDROID_HOME:-}" ] && [ -z "${ANDROID_SDK_ROOT:-}" ]; then
  missing+=("ANDROID_HOME / ANDROID_SDK_ROOT (Android SDK platform 37 + NDK 27)")
fi

if [ "${#missing[@]}" -gt 0 ]; then
  echo "ERROR: Cannot compile native Android ARM64 APK in this environment; missing prerequisites:" >&2
  for item in "${missing[@]}"; do
    echo "  - ${item}" >&2
  done
  exit 2
fi

export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT}}"
if [ -z "${NDK_HOME:-}" ] && [ -d "${ANDROID_HOME}/ndk" ]; then
  export NDK_HOME="$(ls -1d "${ANDROID_HOME}/ndk/"* 2>/dev/null | sort -V | tail -1 || true)"
fi

if command -v rustup >/dev/null 2>&1; then
  rustup target add aarch64-linux-android >/dev/null 2>&1 || true
fi

ANDROID_GEN="${ROOT_DIR}/android/src-tauri/gen/android"
if [ "${MODE}" != "--debug" ]; then
  prop_value() {
    local key="$1" file="$2"
    awk -F= -v key="$key" '$1 ~ "^[[:space:]]*" key "[[:space:]]*$" { sub(/^[^=]*=/, ""); gsub(/^[[:space:]]+|[[:space:]]+$/, ""); print; exit }' "$file"
  }
  if [ -n "${ULTRON_KEYSTORE_FILE:-}" ]; then
    KEYSTORE_PATH="$ULTRON_KEYSTORE_FILE"
    STORE_PASS="${ULTRON_KEYSTORE_PASSWORD:-}"
    KEY_ALIAS="${ULTRON_KEY_ALIAS:-}"
  else
    PROP_FILE=""
    for candidate in "${ANDROID_GEN}/keystore.properties" "${ANDROID_GEN}/key.properties"; do
      if [ -f "$candidate" ]; then PROP_FILE="$candidate"; break; fi
    done
    if [ -z "$PROP_FILE" ]; then
      echo "ERROR: A production keystore is required for a Release APK." >&2
      echo "Configure ULTRON_KEYSTORE_FILE, ULTRON_KEYSTORE_PASSWORD and ULTRON_KEY_ALIAS, or add keystore.properties." >&2
      echo "Use './android/build-apk.sh --debug' only for a local test build." >&2
      exit 2
    fi
    KEYSTORE_PATH="$(prop_value storeFile "$PROP_FILE")"
    STORE_PASS="$(prop_value storePassword "$PROP_FILE")"
    [ -n "$STORE_PASS" ] || STORE_PASS="$(prop_value password "$PROP_FILE")"
    KEY_ALIAS="$(prop_value keyAlias "$PROP_FILE")"
    case "$KEYSTORE_PATH" in /*) ;; *) KEYSTORE_PATH="${ANDROID_GEN}/${KEYSTORE_PATH}" ;; esac
  fi
  if [ -z "$KEYSTORE_PATH" ] || [ ! -s "$KEYSTORE_PATH" ] || [ -z "$STORE_PASS" ] || [ -z "$KEY_ALIAS" ]; then
    echo "ERROR: Release signing configuration is incomplete (keystore file, store password, and key alias are required)." >&2
    exit 2
  fi
fi
echo "==> [3/4] Building signed installable Android ARM64 APK (${MODE})..."
# Note: tauri android build generates tauri.settings.gradle & app/tauri.build.gradle.kts
# before invoking Gradle to compile Rust JNI + Kotlin/DEX and package the signed APK.
cd "${ROOT_DIR}/android"
if [ "${MODE}" = "--debug" ]; then
  ../frontend/node_modules/.bin/tauri android build --apk --debug --target aarch64 --ci --ignore-version-mismatches
else
  ../frontend/node_modules/.bin/tauri android build --apk --target aarch64 --ci --ignore-version-mismatches
fi

echo "==> [4/4] Running Android Kotlin unit tests (arm64 flavor)..."
cd "${ANDROID_GEN}"
chmod +x ./gradlew
./gradlew testArm64DebugUnitTest

echo "==> [4/4] Verifying generated APK signatures..."
APKSIGNER="$(find "${ANDROID_HOME}/build-tools" -type f -name apksigner 2>/dev/null | head -n 1 || true)"
if [ -z "$APKSIGNER" ]; then
  echo "ERROR: apksigner was not found under ${ANDROID_HOME}/build-tools." >&2
  exit 2
fi
APKS=()
while IFS= read -r -d '' apk; do
  APKS+=("$apk")
done < <(find "${ANDROID_GEN}/app/build/outputs/apk" -type f -name '*.apk' ! -name '*-unsigned.apk' -print0)
if [ "${#APKS[@]}" -eq 0 ]; then
  echo "ERROR: No installable APK was produced." >&2
  exit 2
fi
for apk in "${APKS[@]}"; do
  "$APKSIGNER" verify --verbose "$apk"
  "$APKSIGNER" verify --print-certs "$apk"
  printf 'Verified: %s\n' "$apk"
done
echo "==> APK build & signature verification complete."
