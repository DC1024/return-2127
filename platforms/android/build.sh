#!/usr/bin/env bash
# Build a local, ephemeral test APK without Gradle, login or publishing keys.
set -euo pipefail
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
tools=${ANDROID_BUILD_TOOLS:-"$sdk/build-tools/35.0.0"}
jar=${ANDROID_JAR:-"$sdk/platforms/android-35/android.jar"}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p dist "$work"/{assets,classes}
cp docs/index.html "$work/assets/"
"$tools/aapt2" link -o "$work/game.apk" -I "$jar" -A "$work/assets" --manifest platforms/android/AndroidManifest.xml
if [[ -n ${ECJ:-} ]]; then
  java -jar "$ECJ" -8 -proc:none -bootclasspath "$jar:$tools/core-lambda-stubs.jar" -d "$work/classes" platforms/android/MainActivity.java
else
  javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jar:$tools/core-lambda-stubs.jar" -d "$work/classes" platforms/android/MainActivity.java
fi
(cd "$work/classes" && zip -qr ../classes.jar .)
"$tools/d8" --min-api 26 --lib "$jar" --output "$work" "$work/classes.jar"
(cd "$work" && zip -q game.apk classes.dex)
"$tools/zipalign" -f 4 "$work/game.apk" "$work/aligned.apk"
export APK_TEMP_PASS
APK_TEMP_PASS=$(openssl rand -hex 24)
keytool -genkeypair -keystore "$work/debug.p12" -storepass:env APK_TEMP_PASS -alias debug -keyalg RSA -keysize 2048 -validity 365 -dname "CN=2127 Test"
out=dist/return-2127-android-test.apk
"$tools/apksigner" sign --ks "$work/debug.p12" --ks-pass env:APK_TEMP_PASS --out "$out" "$work/aligned.apk"
"$tools/apksigner" verify --verbose "$out"
"$tools/aapt" dump badging "$out" | grep 'launchable-activity'
unzip -p "$out" assets/index.html | cmp - docs/index.html
