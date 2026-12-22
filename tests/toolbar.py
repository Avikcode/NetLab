# סדר והסתרה של כפתורים בסרגל נשארים אחרי סגירה ואחרי עדכון (גם כשהעדכון מוסיף כפתור חדש).
import os, pathlib, json
from playwright.sync_api import sync_playwright
HTML = pathlib.Path(os.environ.get('NETLAB_HTML', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'NetLab.html'))).resolve().as_uri()
bad, errs = [], []
def ck(n, ok, info=''):
    print('OK ' if ok else 'BAD', n, '' if ok else info)
    if not ok: bad.append(n)
with sync_playwright() as p:
    b = getattr(p, os.environ.get('NETLAB_BROWSER', 'chromium')).launch(); pg = b.new_page(viewport={'width': 1400, 'height': 800})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(HTML)
    ids = lambda: pg.evaluate("[...$('header').querySelectorAll('button')].map(b=>b.id)")
    hid = lambda: pg.evaluate("[...$('header').querySelectorAll('button.off')].map(b=>b.id)")
    d0 = ids(); ck('every button has an id', all(d0), d0)
    pg.click('#arr')
    def drag(a, c):
        A, C = pg.locator(a).bounding_box(), pg.locator(c).bounding_box()
        pg.mouse.move(A['x'] + A['width'] / 2, A['y'] + 15); pg.mouse.down(); pg.mouse.move(C['x'] + C['width'] / 2, C['y'] + 15, steps=12); pg.mouse.up()
    drag('#learn', '#undo'); drag('#share', '#cable'); drag('#settings', '#simb')
    pg.click('#demo'); pg.click('#audit'); pg.click('#arr')
    want, wh = ids(), hid(); ck('order changed', want != d0); ck('two hidden', sorted(wh) == ['audit', 'demo'], wh)
    pg.reload(); ck('same after reopening', ids() == want and hid() == wh, (want, ids(), hid()))
    # a layout saved by an older version, before the feedback button existed
    old = [x for x in want if x != 'feedback']; pg.evaluate("o=>localStorage.setItem('netlab-order',JSON.stringify(o))", old)
    pg.reload(); now = ids(); ck('update keeps the order', [x for x in now if x != 'feedback'] == old, now); ck('new button next to share', now.index('feedback') == now.index('share') + 1, now); ck('still hidden', hid() == wh)
    b.close()
print('bad', len(bad), 'errors', errs)
