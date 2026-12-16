#!/bin/bash
# בונה אפליקציות Windows ו-Mac (לא חתומות). דורש Node.js.
cd "$(dirname "$0")"
python3 ../build.py && cp ../NetLab.html ./NetLab.html
npm install
npx @electron/packager . NetLab --platform=win32,darwin --arch=x64,arm64 --out=dist --overwrite --ignore="^/dist"
