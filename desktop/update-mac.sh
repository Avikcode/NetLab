#!/bin/bash
# Puts the current NetLab into the Mac app that is already installed (no Node needed):
# builds NetLab.html, repacks /Applications/NetLab.app (and the copy in ~/Downloads/CCNA if there),
# re-signs it and tells macOS about the netlab:// links and .netlab files.
# NetLab must be closed (or reopened after) to see the update.
set -e
cd "$(dirname "$0")"
python3 ../build.py
for A in "/Applications/NetLab.app" "$HOME/Downloads/CCNA/NetLab Mac/NetLab.app"; do
  [ -d "$A" ] || continue
  python3 repack.py "$A/Contents/Resources/app.asar" "$A/Contents/Info.plist"
  codesign --force --deep --sign - "$A" 2>/dev/null
  codesign --verify --deep "$A"
  echo "updated: $A"
done
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f /Applications/NetLab.app
