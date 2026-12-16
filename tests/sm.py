from h import session
def body(pg,errs):
    pg.click('#demo');pg.wait_for_timeout(300);pg.click('#simb');pg.wait_for_timeout(200)
    pg.screenshot(path='s1.png',clip={'x':0,'y':80,'width':1280,'height':110})
    print('sg exists:',pg.evaluate("!!$('#sg')"))
    pg.select_option('#ss',label='PC1');pg.select_option('#sd',index=pg.evaluate("[...$('#sd').options].findIndex(o=>o.text.startsWith('Server1'))"))
    pg.click('#sn');pg.wait_for_timeout(900);print('after 1 step:',pg.evaluate("$('#sl').children.length"))
    pg.click('#sa');pg.wait_for_timeout(6000);print('events:',pg.evaluate("[...$('#sl').children].map(l=>l.textContent).join(' | ')"))
    # run again after completion
    pg.click('#sn');pg.wait_for_timeout(900);print('rerun list len:',pg.evaluate("$('#sl').children.length"))
    # change dest resets
    pg.select_option('#sd',index=0);print('after change:',pg.evaluate("[$('#sl').children.length,sim]"),errs)
session(body)
