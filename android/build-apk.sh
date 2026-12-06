#!/usr/bin/env bash
# Полная сборка офлайн-APK: статика Next.js + Capacitor + Gradle.
# Использование (из корня проекта): bash android/build-apk.sh "<appName>" "<appId>" ["<bgHex>"] ["<scheme>"]
set -euo pipefail
PROJ_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_NAME="${1:?appName}"
APP_ID="${2:?appId}"
BG="${3:-#8b5cf6}"
SCHEME="${4:-}"

cd "$PROJ_DIR"

echo "== 1/5. Статическая сборка Next.js =="
if [ ! -d out ]; then npx next build; fi
[ -d out ] || { echo "Нет out/ после сборки"; exit 1; }

echo "== 2/5. Capacitor Android =="
CAP="$PROJ_DIR/cap-android"
rm -rf "$CAP"; mkdir -p "$CAP/www"
cp -r out/. "$CAP/www/"
cd "$CAP"
cat > package.json <<'JSON'
{ "name": "cap-wrapper", "version": "1.0.0", "private": true }
JSON
npm install --no-audit --no-fund @capacitor/core@^7 @capacitor/cli@^7 @capacitor/android@^7 >/dev/null 2>&1
cat > capacitor.config.json <<JSON
{
  "appId": "$APP_ID",
  "appName": "$APP_NAME",
  "webDir": "www",
  "android": { "allowMixedContent": false, "backgroundColor": "#ffffff" }
}
JSON
npx cap add android >/dev/null 2>&1 || true

echo "== 3/5. Значки приложения =="
if [ -f "$PROJ_DIR/assets/icon.png" ] && [ -f "$PROJ_DIR/assets/foreground.png" ]; then
  python3 "$PROJ_DIR/android/make_graphics.py" "$CAP/android/app/src/main/res" "$PROJ_DIR/assets" "$BG" "Эзотерический циферблат" || true
fi

if [ -n "$SCHEME" ]; then
  echo "== 3b. Глубокая ссылка: $SCHEME =="
  python3 "$PROJ_DIR/android/add_deeplink.py" "$CAP/android/app/src/main/AndroidManifest.xml" "$SCHEME" || true
fi

echo "== 4/5. Gradle assembleDebug =="
cd "$CAP/android"
grep -q aapt2FromMavenOverride gradle.properties || \
  echo 'android.aapt2FromMavenOverride=/opt/android-sdk/build-tools/34.0.0/aapt2' >> gradle.properties
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-/opt/android-sdk}"
export ANDROID_HOME="$ANDROID_SDK_ROOT"
./gradlew --no-daemon assembleDebug

echo "== 5/5. Готово =="
find . -name '*.apk' -exec ls -la {} \;
