#!/bin/bash
# Installs the APK on a running emulator, plays for a moment and saves screenshots to shots/.
set -u; P=com.bubbacars.game; mkdir -p shots
adb install -r BubbaCars.apk || exit 1
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c; adb shell am start -W -n $P/.MainActivity; sleep 40
snap() { adb exec-out screencap -p > shots/$1.png; }
read -r A B < <(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+' | tr x ' '); W=$((A>B?A:B)); H=$((A>B?B:A)); echo "screen $W x $H"
snap 1-title; adb shell input tap $((W/2)) $((H/2)); sleep 12; snap 2-start
adb shell input swipe $((W*75/100)) $((H*35/100)) $((W*76/100)) $((H*35/100)) 9000; sleep 4; snap 3-hold
adb shell input keyevent BACK; sleep 3; snap 4-after-one-back
adb shell dumpsys activity activities | grep -m1 -i resumed | grep -q $P && echo 'one Back press keeps the game open' || { echo 'FAIL: one Back press left the game'; exit 1; }
adb shell input keyevent HOME; sleep 3; adb shell am start -W -n $P/.MainActivity; sleep 8; snap 5-resumed
adb logcat -d > shots/logcat.txt; PID=$(adb shell pidof $P | tr -d '\r'); [ -n "$PID" ] || { echo "FAIL: the app is not running"; exit 1; }
grep -E "FATAL EXCEPTION|Uncaught|CONSOLE" shots/logcat.txt | head -20
if grep -E "^[0-9-]+ [0-9:.]+ +$PID " shots/logcat.txt | grep -E "FATAL EXCEPTION|Uncaught"; then echo "FAIL: error in the game"; exit 1; fi
python3 tools/check_shots.py
