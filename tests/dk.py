from h import session
def c(pg,i):
    b=pg.locator('#net g[data-id="%d"]'%i).bounding_box();return b['x']+b['width']/2,b['y']+12
def body(pg,errs):
    pg.click('#demo');pg.wait_for_timeout(300)
    pg.screenshot(path='d0.png')
    print('no sel aside visible:',pg.evaluate("getComputedStyle($('#side')).display"),'hint',pg.evaluate("!$('#hint').hidden"))
    pg.mouse.click(*c(pg,3));pg.wait_for_timeout(300)  # router
    print(pg.evaluate("JSON.stringify([$('#side').getBoundingClientRect().toJSON(),$('#net').getBoundingClientRect().toJSON()])"))
    pg.fill('#cmd','en');pg.press('#cmd','Enter');pg.fill('#cmd','show running-config');pg.press('#cmd','Enter')
    pg.fill('#cmd','conf t');pg.press('#cmd','Enter')
    pg.screenshot(path='d1.png')
    print('focus in cmd:',pg.evaluate("document.activeElement.id"),'term len',pg.evaluate("$('#term').textContent.length"))
    # device in the lower area still visible?
    print('selected device visible:',pg.evaluate("(()=>{const r=$('#net g[data-id=\"3\"]').getBoundingClientRect(),n=$('#net').getBoundingClientRect();return r.bottom<=n.bottom+1})()"))
    # resize via grip
    g=pg.locator('#dgrip').bounding_box();pg.mouse.move(g['x']+300,g['y']+5);pg.mouse.down();pg.mouse.move(g['x']+300,420);pg.mouse.up()
    print('height after drag',pg.evaluate("$('#side').getBoundingClientRect().height"))
    pg.click('#dkside');pg.wait_for_timeout(200);print('side mode:',pg.evaluate("[document.body.classList.contains('dock'),$('#side').getBoundingClientRect().width]"));pg.screenshot(path='d2.png')
    pg.click('#dkdock');pg.wait_for_timeout(200);print('dock again:',pg.evaluate("document.body.classList.contains('dock')"))
    pg.click('#dkx');pg.wait_for_timeout(200);print('closed:',pg.evaluate("getComputedStyle($('#side')).display"),errs)
session(body)
