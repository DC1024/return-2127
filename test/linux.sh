#!/usr/bin/env bash
# Use the actual unpacked launcher. The headless adapter passes its file URL
# to Chromium and checks the rendered game before and after departure.
set -euo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
dpkg-deb -x dist/return-2127-linux.deb "$work"
cat > "$work/chromium" <<'EOF'
#!/usr/bin/env python3
import sys,os
from playwright.sync_api import sync_playwright
arg=sys.argv[1]
assert arg.startswith('--app=file:///')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    p=b.new_context(offline=True).new_page()
    p.goto(arg[len('--app='):])
    p.click('#begin')
    p.click('#skip')
    p.click('[data-key=A]')
    p.click('#depart')
    assert p.get_attribute('#content','data-event')=='station-a'
    p.click('#defer-work')
    assert p.get_attribute('#content','data-event')=='CAR-01'
    print('PASS extracted Linux launcher argument, offline Chromium',p.title(),'CAR-01')
    b.close()
EOF
chmod +x "$work/chromium"
PATH="$work:$PATH" "$work/usr/bin/return-2127"
