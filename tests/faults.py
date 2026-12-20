# כל תקלה ב"מצא את התקלה": עם התקלה PC1 לא מגיע ל-PC2, ואחרי התיקון (cure) כן. גם כמה צירופים של שתי תקלות.
import pathlib, os, json
from playwright.sync_api import sync_playwright
u = pathlib.Path(os.environ.get('NETLAB_HTML', pathlib.Path(__file__).resolve().parent.parent / 'NetLab.html')).resolve().as_uri()
CURE = """(k)=>{const f=FAULTS.find(x=>x.k==k);for(const [n,c] of f.cure){const d=byName(n);
 if(typeof c=='string'){c.split(';').forEach(x=>run(d,x));logs[d.id]='';delete modes[d.id]}
 else{for(const [key,v] of Object.entries(c)){if(key=='gw')d.gw=v;else iface(d,0)[key]=v}}}}"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(u)
    ks = pg.evaluate("FAULTS1().map(f=>f.k)")
    combos = pg.evaluate("(()=>{const o=new Set();for(let i=0;i<40;i++)o.add(faultCombo());return [...o].slice(0,12)})()")
    bad = 0
    for k in ks + combos:
        pg.evaluate(f"taskOpen('tr','{k}')")
        before = pg.evaluate("pingOk('PC1','PC2')")
        pg.evaluate(CURE, k)
        after = pg.evaluate("pingOk('PC1','PC2')")
        ok = before is False and after is True
        if not ok: bad += 1
        print('OK ' if ok else 'BAD', k, 'before', before, 'after', after)
    print('bad', bad, 'of', len(ks) + len(combos), 'errors', errs); b.close()
