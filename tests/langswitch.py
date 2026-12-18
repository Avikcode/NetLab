"""Language switch: new user in an English browser gets English, existing user keeps Hebrew,
Settings → עברית / English reloads in that language and remembers it, and the lab stays."""
import os, pathlib
from playwright.sync_api import sync_playwright
u = pathlib.Path(os.environ.get('NETLAB_HTML', pathlib.Path(__file__).resolve().parent.parent / 'NetLab.html')).resolve().as_uri()
st = lambda pg: pg.evaluate("[LANG, document.documentElement.dir, document.querySelector('#demo')?.parentElement ? document.querySelector('#top')?.innerText.includes('Sample network') : null, S.d.length]")
with sync_playwright() as p:
    b = getattr(p, os.environ.get('NETLAB_BROWSER', 'chromium')).launch()
    for loc in ('en-US', 'he-IL'):
        c = b.new_context(locale=loc); pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(u); pg.wait_for_timeout(300)
        print('new user', loc, st(pg))
        pg.click('#demo'); pg.wait_for_timeout(300)
        other = 'he' if pg.evaluate('LANG') == 'en' else 'en'
        pg.click('#settings'); pg.click(f'#langset [data-lang={other}]'); pg.wait_for_load_state(); pg.wait_for_timeout(400)
        print(' switched to', other, st(pg))
        pg.reload(); pg.wait_for_timeout(300); print(' after reload', st(pg), 'errors', errs)
        c.close()
    c = b.new_context(locale='en-US'); pg = c.new_page(); pg.goto(u)
    pg.evaluate("localStorage.setItem('netlab-tabs', '{}'); localStorage.removeItem('netlab-lang')"); pg.reload(); pg.wait_for_timeout(300)
    print('existing user, English browser:', pg.evaluate('LANG'))
    b.close()
