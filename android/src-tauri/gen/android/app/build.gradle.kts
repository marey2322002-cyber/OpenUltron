import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("rust")
}

val tauriProperties = Properties().apply {
    val propFile = file("tauri.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

android {
    compileSdk = 37
    namespace = "com.ultron.phone"
    defaultConfig {
        manifestPlaceholders["usesCleartextTraffic"] = "false"
        applicationId = "com.ultron.phone"
        minSdk = 24
        targetSdk = 37
        versionCode = tauriProperties.getProperty("tauri.android.versionCode", "1").toInt()
        versionName = tauriProperties.getProperty("tauri.android.versionName", "1.0")
    }
    signingConfigs {
        val envKeystore = providers.environmentVariable("ULTRON_KEYSTORE_FILE").orNull
        val propFile = sequenceOf(
            rootProject.file("keystore.properties"),
            rootProject.file("key.properties"),
        ).firstOrNull { it.exists() }
        val keystoreProps = Properties().apply {
            if (propFile != null) {
                propFile.inputStream().use { load(it) }
            }
        }
        val resolvedPath = envKeystore?.takeIf { it.isNotBlank() }
            ?: keystoreProps.getProperty("storeFile")?.takeIf { it.isNotBlank() }
        val resolvedFile = resolvedPath?.let { path ->
            val f = file(path)
            if (f.exists()) f else rootProject.file(path).takeIf { it.exists() }
        }
        if (resolvedFile != null) {
            create("release") {
                storeFile = resolvedFile
                storePassword = providers.environmentVariable("ULTRON_KEYSTORE_PASSWORD").orNull
                    ?: keystoreProps.getProperty("storePassword")
                    ?: keystoreProps.getProperty("password")
                    ?: ""
                keyAlias = providers.environmentVariable("ULTRON_KEY_ALIAS").orNull
                    ?: keystoreProps.getProperty("keyAlias")
                    ?: ""
                keyPassword = providers.environmentVariable("ULTRON_KEY_PASSWORD").orNull
                    ?: keystoreProps.getProperty("keyPassword")
                    ?: keystoreProps.getProperty("password")
                    ?: ""
            }
        }
    }
    buildTypes {
        getByName("debug") {
            manifestPlaceholders["usesCleartextTraffic"] = "true"
            isDebuggable = true
            isJniDebuggable = true
            isMinifyEnabled = false
            packaging {
                jniLibs.keepDebugSymbols.add("*/arm64-v8a/*.so")
                jniLibs.keepDebugSymbols.add("*/armeabi-v7a/*.so")
                jniLibs.keepDebugSymbols.add("*/x86/*.so")
                jniLibs.keepDebugSymbols.add("*/x86_64/*.so")
            }
        }
        getByName("release") {
            // Never sign a production Release variant with the public Android debug key.
            // Without a configured release keystore, Gradle leaves this variant unsigned;
            // CI verifies signatures and only uploads a Release APK when production secrets exist.
            signingConfigs.findByName("release")?.let { signingConfig = it }
            optimization {
               enable = true
            }
            proguardFiles(
                *fileTree(".") {
                  include("**/*.pro")
                  exclude("build/**")
                }.files.toTypedArray()
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
    buildFeatures {
        buildConfig = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget = JvmTarget.JVM_1_8
    }
}

rust {
    rootDirRel = "../../../"
}

dependencies {
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.lifecycle:lifecycle-process:2.10.0")
    implementation("com.google.zxing:core:3.5.3") // reads the PC's link code
    // Gemma on the phone. 0.17+ needs a newer Kotlin than this project has.
    implementation("com.google.ai.edge.litertlm:litertlm-android:0.21.0")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.1.4")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.0")
}

apply(from = file("tauri.build.gradle.kts"))
