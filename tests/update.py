# בדיקת "יש גרסה חדשה": GitHub מוחלף בתשובה מזויפת (בלי רשת אמיתית).
import os, json, pathlib
from playwright.sync_api import sync_playwright
HTML = pathlib.Path(os.environ.get('NETLAB_HTML', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'NetLab.html'))).resolve().as_uri()
REL = lambda tag: json.dumps({'tag_name': tag, 'html_url': 'https://github.com/Avikcode/NetLab/releases/tag/' + tag, 'assets': [
    {'name': n, 'browser_download_url': 'https://example.test/' + n} for n in ('NetLab-Mac.zip', 'NetLab-Windows.zip')]})
bad, errs = [], []
with sync_playwright() as p:
    b = getattr(p, os.environ.get('NETLAB_BROWSER', 'chromium')).launch()
    for tag, app, want in [('v9.9.9', '', 'avikcode.github.io/NetLab/'), ('v9.9.9', 'MacIntel', 'NetLab-Mac.zip'), ('v9.9.9', 'Win32', 'NetLab-Windows.zip'), ('v1.0.0', '', None), ('ERR', '', 'err')]:
        pg = b.new_page(viewport={'width': 1280, 'height': 720})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('https://api.github.com/**', (lambda t: lambda r: r.fulfill(status=500, body='x') if t == 'ERR' else r.fulfill(status=200, content_type='application/json', body=REL(t), headers={'Access-Control-Allow-Origin': '*'}))(tag))
        if app:
            pg.add_init_script(f"window.netlabFS={{}};Object.defineProperty(navigator,'platform',{{get:()=>'{app}'}})")
        pg.goto(HTML)
        pg.evaluate("window.__open=[];window.open=u=>{__open.push(u)}")
        pg.click('#settings'); pg.click('#nlvchk'); pg.wait_for_timeout(400)
        msg = pg.inner_text('#nlvmsg'); bar = pg.query_selector('#nlnew')
        if want == 'err':
            ok = bar is None and ('GitHub' in msg)
        elif want is None:
            ok = bar is None and '✓' in msg
        else:
            pg.click('#nlnew [data-u=dl]'); pg.click('#nlnew [data-u=news]')
            op = [u for u in pg.evaluate('__open') if u]
            ok = bar is not None and op[0].endswith(want) and op[1].endswith(tag) and '9.9.9' in bar.inner_text()
            pg.click('#nlnew .x')
            ok = ok and pg.query_selector('#nlnew') is None and pg.evaluate("JSON.parse(localStorage.getItem('netlab-upd')).skip") == tag
        print('OK ' if ok else 'BAD', tag, app or 'browser', '|', msg)
        if not ok: bad.append(tag)
        pg.close()
    b.close()
print('bad', len(bad), 'errors', errs)
