#!/bin/bash
# Builds Shann-Photo-Studio.apk from the web app one folder up. Ubuntu packages needed:
#   aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk
# Usage: KEYSTORE=/path/suga.keystore KEYPASS=... ./build.sh
# Keep the keystore safe and out of this repository: a phone accepts an update only if it is signed with the same key.
set -euo pipefail
cd "$(dirname "$0")"
: "${KEYSTORE:?}" "${KEYPASS:?}"
CODE=4 NAME=1.2
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
B=$(mktemp -d); trap 'rm -rf "$B"' EXIT
mkdir -p "$B/assets/www/fonts" "$B/assets/www/attire" "$B/assets/www/ai" "$B/gen" "$B/classes"
cp ../index.html ../suga.css ../engine.js ../app.js ../wear.js "$B/assets/www/"; cp ../attire/*.webp "$B/assets/www/attire/"; cp ../ai/* "$B/assets/www/ai/"; cp ../fonts/* "$B/assets/www/fonts/"
aapt package -f -m -J "$B/gen" -M AndroidManifest.xml -S res -A "$B/assets" -I "$JAR" -F "$B/raw.apk" \
  --min-sdk-version 24 --target-sdk-version 34 --version-code $CODE --version-name $NAME
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$JAR" -d "$B/classes" $(find src "$B/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$B/classes.dex" "$B/classes"
(cd "$B" && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 "$B/raw.apk" "$B/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out Shann-Photo-Studio.apk "$B/aligned.apk"
rm -f Shann-Photo-Studio.apk.idsig
apksigner verify --min-sdk-version 24 Shann-Photo-Studio.apk && ls -l Shann-Photo-Studio.apk
