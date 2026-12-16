import time
from h import session
def c(pg,i):
    b=pg.locator('#net g[data-id="%d"]'%i).bounding_box();return b['x']+b['width']/2,b['y']+12
def body(pg,errs):
    pg.click('#demo');pg.wait_for_timeout(300);pg.click('#pdub')
    pg.mouse.click(*c(pg,1));pg.mouse.click(*c(pg,5));pg.wait_for_timeout(2600);print('success row ok =',pg.evaluate("pduRows.at(-1).ok"))
    # timeout case: ACL drops icmp at router
    pg.evaluate("()=>{R(S.d[3],'en;conf t;access-list 100 deny icmp any any;access-list 100 permit ip any any;int g0/0;ip access-group 100 in;end')}")
    t=time.time();pg.mouse.click(*c(pg,1));pg.mouse.click(*c(pg,5))
    for w in (1.6,1.5,1.2):
        pg.wait_for_timeout(int(w*1000));print('t=%.1fs'%(time.time()-t),pg.evaluate("[pduRows.at(-1).ok,pduRows.at(-1).wait]"),'|',pg.evaluate("$('#pdu .r').innerText.replace(/\\n/g,' ').slice(0,70)"))
    pg.wait_for_timeout(500);print('t=%.1fs'%(time.time()-t),pg.evaluate("[pduRows.at(-1).ok,pduRows.at(-1).why.slice(0,45)]"))
    # unreachable: new PC in another subnet connected to the switch (router has no route to 172.16.5.5)
    pg.evaluate("()=>{delete S.d[3].acg;const x=make('pc',420,420);iface(x,0).ip='172.16.5.5';connect(x,S.d[2]);pick([]);draw()}")
    pg.wait_for_timeout(300);t=time.time();pg.mouse.click(*c(pg,1));pg.mouse.click(*c(pg,6));pg.wait_for_timeout(2600)
    print('unreach t=%.1fs'%(time.time()-t),pg.evaluate("[pduRows.at(-1).ok,pduRows.at(-1).why.slice(0,60)]"),errs)
session(body)
