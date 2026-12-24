# חלון "איך מתחילים": ✕ סוגר, נשאר סגור אחרי טעינה, וההגדרות מחזירות
import os
from h import session
bad=[]
def body(pg,errs):
    def ck(n,ok,i=''):
        print('OK ' if ok else 'BAD',n,'' if ok else i)
        if not ok: bad.append(n)
    vis=lambda:pg.locator('#hint').is_visible()
    pg.evaluate("()=>{localStorage.removeItem('netlab-nohint')}"); pg.reload(); pg.wait_for_timeout(300)
    ck('shown first',vis())
    if os.environ.get('SHOT'): pg.screenshot(path=os.environ['SHOT'])
    pg.click('#hintx'); ck('closed',not vis())
    pg.evaluate("()=>{const d=make('pc',500,200);pick([d.id]);draw()}"); pg.evaluate("()=>{pick([]);draw()}"); ck('stays closed after selecting a device',not vis())
    pg.reload(); pg.wait_for_timeout(300); ck('stays closed after reload',not vis())
    pg.click('#settings'); ck('settings: off',not pg.locator('#hintset input').is_checked())
    if os.environ.get('SHOT'): pg.screenshot(path=os.environ['SHOT']+'.2.png')
    pg.click('#hintset'); pg.click('#fsc'); pg.evaluate("()=>{pick([]);draw()}"); ck('settings bring it back',vis())
    pg.reload(); pg.wait_for_timeout(300); pg.evaluate("()=>{pick([]);draw()}"); ck('back after reload',vis())
    print('starthint bad',len(bad)+len(errs),errs)
session(body)
