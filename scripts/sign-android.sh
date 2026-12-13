#!/usr/bin/env bash
set -euo pipefail
umask 077
tools="$ANDROID_HOME/build-tools/36.0.0"
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$temp/release.p12"
unset ANDROID_KEYSTORE_BASE64
"$tools/zipalign" -f -P 16 4 "$1" "$temp/aligned.apk"
"$tools/apksigner" sign --ks "$temp/release.p12" --ks-key-alias static \
  --ks-pass env:ANDROID_KEYSTORE_PASSWORD --v4-signing-enabled false \
  --out "$temp/release.apk" "$temp/aligned.apk"
unset ANDROID_KEYSTORE_PASSWORD
"$tools/zipalign" -c -P 16 4 "$temp/release.apk"
"$tools/apksigner" verify --verbose --print-certs "$temp/release.apk" > "$temp/cert"
grep -Fx "Signer #1 certificate SHA-256 digest: $(cat release-keys/android.sha256)" "$temp/cert"
grep -Fx 'Number of signers: 1' "$temp/cert"
"$tools/aapt" dump badging "$temp/release.apk" > "$temp/info"
grep -F "package: name='com.aetheria.vpet' versionCode='$VERSION_CODE' versionName='$VERSION'" "$temp/info"
if grep -q '^application-debuggable' "$temp/info"; then
  echo 'Refusing to publish a debuggable APK' >&2
  exit 1
fi
cp "$temp/release.apk" "$2"
