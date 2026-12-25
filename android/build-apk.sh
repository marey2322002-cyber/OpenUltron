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

# Ensure a fallback debug keystore exists on fresh machines when no release keystore is configured
ANDROID_GEN="${ROOT_DIR}/android/src-tauri/gen/android"
if [ -z "${ULTRON_KEYSTORE_FILE:-}" ] && [ ! -f "${ANDROID_GEN}/keystore.properties" ] && [ ! -f "${ANDROID_GEN}/key.properties" ]; then
  mkdir -p "${HOME}/.android"
  if [ ! -f "${HOME}/.android/debug.keystore" ] && command -v keytool >/dev/null 2>&1; then
    keytool -genkeypair -noprompt \
      -keystore "${HOME}/.android/debug.keystore" \
      -storepass android \
      -alias androiddebugkey \
      -keypass android \
      -keyalg RSA -keysize 2048 -validity 10000 \
      -dname "CN=Android Debug,O=Android,C=US"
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

echo "==> APK build & verification complete! Output files:"
find "${ANDROID_GEN}/app/build/outputs/apk" -name "*.apk" ! -name "*-unsigned.apk" -print
