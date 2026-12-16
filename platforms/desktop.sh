#!/usr/bin/env bash
set -euo pipefail
mkdir -p build/win dist
cp docs/index.html build/win/
if [[ -n ${ZIG:-} ]]; then
  cc=("$ZIG" cc -target x86_64-windows-gnu)
else
  cc=(x86_64-w64-mingw32-gcc)
fi
"${cc[@]}" -Os -municode -mwindows -s platforms/windows/launcher.c -lshlwapi -luser32 -o build/win/Return2127.exe
file build/win/Return2127.exe | grep 'PE32+'
(cd build/win && zip -q ../../dist/return-2127-windows-x64.zip Return2127.exe index.html)
unzip -p dist/return-2127-windows-x64.zip index.html | cmp docs/index.html -
root=build/linux
mkdir -p "$root"/{DEBIAN,usr/bin,usr/share/{applications,return-2127}}
cp docs/index.html "$root/usr/share/return-2127/"
install -m755 platforms/linux/return-2127 "$root/usr/bin/"
cat >"$root/DEBIAN/control" <<EOF
Package: return-2127
Version: $(node -p 'require("./package.json").version')
Architecture: all
Maintainer: DC1024 <34479243+DC1024@users.noreply.github.com>
Depends: xdg-utils
Recommends: chromium | google-chrome-stable
Description: 2127 offline narrative game in a browser app window
EOF
cat >"$root/usr/share/applications/return-2127.desktop" <<EOF
[Desktop Entry]
Name=2127：返航
Type=Application
Exec=return-2127
Terminal=false
Categories=Game;
EOF
dpkg-deb --root-owner-group --build "$root" dist/return-2127-linux.deb
dpkg-deb -x dist/return-2127-linux.deb build/unpacked
cmp docs/index.html build/unpacked/usr/share/return-2127/index.html
dpkg-deb --contents dist/return-2127-linux.deb
