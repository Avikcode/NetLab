from h import session
def body(pg,errs):
    pg.keyboard.press('n');pg.mouse.click(600,400)
    pg.keyboard.type('שורה ראשונה');pg.keyboard.press('Shift+Enter');pg.keyboard.type('line two');pg.keyboard.press('Shift+Enter');pg.keyboard.press('Shift+Enter');pg.keyboard.type('שורה 4')
    print('box open',pg.locator('textarea').count());pg.keyboard.press('Enter');pg.wait_for_timeout(200)
    print('saved',pg.evaluate("S.t"),'| tspans',pg.evaluate("document.querySelectorAll('#net text[data-t] tspan').length"))
    pg.locator('#net text[data-t]').first.click(force=True);pg.wait_for_timeout(200)
    print('reopen value',repr(pg.evaluate("document.querySelector('textarea')?.value")))
    pg.click('button:text-is("↵ שורה חדשה")');pg.keyboard.type('after button');pg.keyboard.press('Enter');pg.wait_for_timeout(200)
    print('after',pg.evaluate("S.t[0].s"));pg.reload();print('persist',pg.evaluate("S.t[0].s.split('\\n').length"),errs)
    pg.screenshot(path='note.png',clip={'x':380,'y':300,'width':420,'height':220})
session(body)
