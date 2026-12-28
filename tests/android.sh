#!/usr/bin/env bash
# Installs the APK on a running emulator, opens screens, presses Back, and fails if the app crashed.
set -euo pipefail
PKG=app.handshake.prototype; OUT=android-check; mkdir -p $OUT
shot() { sleep "${2:-4}"; adb exec-out screencap -p > "$OUT/$1.png"; }
sees() { # the screen must contain this text
  for _ in 1 2 3 4 5 6; do adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true; adb shell cat /sdcard/ui.xml > $OUT/ui.xml || true; grep -q "$1" $OUT/ui.xml && { echo "sees: $1"; return; }; sleep 3; done
  echo "MISSING: $1"; adb exec-out screencap -p > $OUT/failed.png; adb logcat -d -t 300 > $OUT/logcat.txt; exit 1; }
link() { adb shell am start -W -a android.intent.action.VIEW -d "'handshake:///$1'" $PKG >/dev/null; }
adb install -r "$1"
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 2; for n in a b c d; do adb exec-out screencap -p > "$OUT/0-splash-$n.png"; done
sees 'জিনিস দেখি'; shot 1-welcome
link home; sees 'সব জিনিস'; shot 2-home
link item/p-laptop; sees 'জিনিসের বিবরণ'; shot 3-item
adb shell input keyevent KEYCODE_BACK; sees 'সব জিনিস'; shot 4-after-back
link profile; sees 'এখন আছেন'; shot 5-profile
link demo; sees 'ডেমো মেনু'; shot 7-demo
link area; sees 'এই এলাকা বেছে নিন'; shot 6-map 8
adb shell pidof $PKG
adb logcat -d > $OUT/logcat.txt
if grep -E 'FATAL EXCEPTION|ReactNativeJS.*(TypeError|ReferenceError)' $OUT/logcat.txt; then echo 'App crashed'; exit 1; fi
