#!/usr/bin/env bash
set -euo pipefail
target=$1
arch=$(uname -m)
app="build/$target/Return2127.app"
mkdir -p "$app" dist
export target app
case "$target" in
macos)
  mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
  xcrun --sdk macosx swiftc -swift-version 5 -O -target "$arch-apple-macosx13.0" platforms/apple/mac.swift -o "$app/Contents/MacOS/Return2127"
  cp docs/index.html "$app/Contents/Resources/"
  ;;
ios-simulator)
  xcrun --sdk iphonesimulator swiftc -parse-as-library -swift-version 5 -O -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" -target "$arch-apple-ios16.0-simulator" platforms/apple/iOS.swift -o "$app/Return2127"
  cp docs/index.html "$app/"
  ;;
*) exit 2;;
esac
python3 - <<'PY'
import os,plistlib,json,pathlib
path=pathlib.Path(os.environ['app'])
info=dict(CFBundleExecutable="Return2127",CFBundleIdentifier="io.github.dc1024.return2127",
          CFBundleName="Return2127",CFBundleDisplayName="2127：返航",CFBundlePackageType="APPL",
          CFBundleShortVersionString=json.load(open('package.json'))['version'],CFBundleVersion="315",
          CFBundleInfoDictionaryVersion="6.0",CFBundleDevelopmentRegion='zh_CN')
if os.environ['target']=='macos':
    path=path/'Contents'
    info.update(LSMinimumSystemVersion='13.0',NSHighResolutionCapable=True)
else:
    info.update(MinimumOSVersion='16.0',UIDeviceFamily=[1,2],UILaunchScreen={},LSRequiresIPhoneOS=True,
                CFBundleSupportedPlatforms=['iPhoneSimulator'],DTPlatformName='iphonesimulator')
(path/'Info.plist').write_bytes(plistlib.dumps(info))
PY
codesign --force --sign - "$app"
codesign --verify --strict "$app"
ditto -c -k --keepParent "$app" "dist/return-2127-$target-$arch.zip"
if [[ "$target" == macos ]]; then
  "$app/Contents/MacOS/Return2127" &
  pid=$!
  sleep 5
  kill -0 "$pid"
  kill "$pid"
else
  udid=$(xcrun simctl list devices available -j | python3 -c 'import json,sys; print(next(d["udid"] for group in json.load(sys.stdin)["devices"].values() for d in group if d["name"].startswith("iPhone")))')
  xcrun simctl bootstatus "$udid" -b
  xcrun simctl install "$udid" "$app"
  xcrun simctl launch "$udid" io.github.dc1024.return2127
fi
