from h import session
def c(pg,i):
    b=pg.locator('#net g[data-id="%d"]'%i).bounding_box();return b['x']+b['width']/2,b['y']+12
def body(pg,errs):
    pg.click('#demo');pg.wait_for_timeout(300)
    pg.mouse.click(*c(pg,4));pg.wait_for_timeout(300)  # router
    print('menu hidden initially:',pg.evaluate("$('#dkmenu').hidden"),'| loose reset buttons in cfg:',pg.evaluate("[...$('#cfg').children].filter(x=>x.tagName=='BUTTON').length"))
    pg.fill('#cmd','en');pg.press('#cmd','Enter');pg.fill('#cmd','conf t');pg.press('#cmd','Enter');pg.fill('#cmd','hostname ZZ');pg.press('#cmd','Enter')
    pg.click('#dkmore');print('open:',not pg.evaluate("$('#dkmenu').hidden"));pg.screenshot(path='m_open.png')
    pg.click('text=/^(איפוס הגדרות הציוד|Reset device settings)$/');print('confirm text:',pg.evaluate("$('#dkmenu button').textContent"),'menu open',not pg.evaluate("$('#dkmenu').hidden"))
    pg.click('text=/^(לחצו שוב לאישור|Click again to confirm)$/');pg.wait_for_timeout(200);print('after reset name',pg.evaluate("dev(%d)&&1"%4),pg.evaluate("$('#term').textContent.includes('ZZ')"))
    pg.click('#dkmore');pg.click('text=/^(ייבוא הגדרות|Import config)/');print('modal:',pg.evaluate("!!document.querySelector('textarea')"),'menu closed',pg.evaluate("$('#dkmenu').hidden"))
    pg.screenshot(path='m_modal.png');print(pg.evaluate("[sel.size,document.body.classList.contains('dock'),getComputedStyle($('#side')).display,!!$('#dkside')]"))
    pg.evaluate("document.querySelector('textarea').closest('div').parentNode.remove()");pg.click('#dkside');pg.wait_for_timeout(200);pg.screenshot(path='m_side.png');print('side:',pg.evaluate("[!!$('#dkmore'),!!$('#dkdock')]"),errs)
session(body)
