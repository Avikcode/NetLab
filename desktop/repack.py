"""Puts a new NetLab.html into an already-built Electron app (no Node needed).
Rebuilds resources/app.asar with correct integrity hashes and, on Mac, updates the
ElectronAsarIntegrity hash in Info.plist.  Usage: python3 repack.py <app.asar> [Info.plist]"""
import hashlib, json, struct, sys, plistlib, pathlib
here = pathlib.Path(__file__).resolve().parent
asar, plist = pathlib.Path(sys.argv[1]), (pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None)
raw = asar.read_bytes()
hsize = struct.unpack('<I', raw[4:8])[0]; jlen = struct.unpack('<I', raw[12:16])[0]
head = json.loads(raw[16:16 + jlen]); base = 8 + hsize
new = {'NetLab.html': (here.parent / 'NetLab.html').read_bytes(), 'main.js': (here / 'main.js').read_bytes(), 'preload.js': (here / 'preload.js').read_bytes()}
for k in new:  # files that are new to the package (e.g. preload.js) get an entry
    head['files'].setdefault(k, {'size': 0, 'offset': '0'})
blobs = []
def walk(node, path=''):
    for k, v in node['files'].items():
        p = path + k
        if 'files' in v: walk(v, p + '/'); continue
        if v.get('unpacked'): continue
        data = new.get(p) or raw[base + int(v['offset']): base + int(v['offset']) + v['size']]
        off = sum(len(b) for b in blobs); blobs.append(data)
        h = hashlib.sha256(data).hexdigest()
        bl = [hashlib.sha256(data[i:i + 4194304]).hexdigest() for i in range(0, max(len(data), 1), 4194304)]
        v.update(size=len(data), offset=str(off), integrity={'algorithm': 'SHA256', 'hash': h, 'blockSize': 4194304, 'blocks': bl})
walk(head)
js = json.dumps(head, separators=(',', ':'), ensure_ascii=False).encode()
pad = (4 - len(js) % 4) % 4
hp = struct.pack('<II', len(js) + 4 + pad, len(js)) + js + b'\0' * pad
asar.write_bytes(struct.pack('<II', 4, len(hp)) + hp + b''.join(blobs))
if plist:
    d = plistlib.loads(plist.read_bytes())
    if 'ElectronAsarIntegrity' in d:
        d['ElectronAsarIntegrity']['Resources/app.asar']['hash'] = hashlib.sha256(js).hexdigest()
    # netlab:// links open this app (Mac reads the scheme from Info.plist)
    d['CFBundleURLTypes'] = [{'CFBundleURLName': 'NetLab lab link', 'CFBundleURLSchemes': ['netlab']}]
    # .netlab files open with NetLab (double-click in Finder)
    d['UTExportedTypeDeclarations'] = [{'UTTypeIdentifier': 'com.netlab.lab', 'UTTypeDescription': 'NetLab lab', 'UTTypeConformsTo': ['public.data', 'public.content'],
                                        'UTTypeTagSpecification': {'public.filename-extension': ['netlab']}}]
    d['CFBundleDocumentTypes'] = [{'CFBundleTypeName': 'NetLab lab', 'CFBundleTypeRole': 'Editor', 'LSHandlerRank': 'Owner', 'LSItemContentTypes': ['com.netlab.lab'],
                                   'CFBundleTypeExtensions': ['netlab'], 'CFBundleTypeIconFile': 'electron.icns'}]
    plist.write_bytes(plistlib.dumps(d))
print('ok', asar, len(new['NetLab.html']), 'bytes')
