# the port list in the device panel follows the lights live
from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const r=make('rt',300,100),s=make('sw',300,250),p=make('pc',100,400);connect(r,s);connect(s,p);window.D={r,s,p};
    draw();sel.clear();sel.add(s.id);panel()}""")
    P=lambda:pg.evaluate("()=>document.querySelector('#ports')?.innerText||''")
    R=lambda d,c:pg.evaluate("([d,c])=>{R(D[d],c);draw()}",[d,c])
    ok=lambda name,v:print(('ok   ' if v else 'FAIL ')+name)
    pg.wait_for_timeout(3600);print(P())
    ok('switch ports on after light', P().count('דלוק')==2 or P().count('Up')==2)
    R('s','en;conf t;int f0/2;shutdown')
    ok('shutdown shows off at once', 'כבוי' in P() or 'Down' in P())
    R('s','no shutdown');t=P();print(t)
    ok('connecting while light red', 'מתחבר' in t or 'Connecting' in t)
    pg.wait_for_timeout(3600);t=P();print(t)
    ok('on when light turns green', t.count('דלוק')==2 or t.count('Up')==2)
    ok('light really green', pg.evaluate("()=>portLight(D.s,1).fill")=='#27b35a')
    pg.evaluate("()=>{sel.clear();sel.add(D.r.id);panel()}")
    R('r','en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut')
    ok('router ip shown live', '192.168.1.254' in P())
    pg.wait_for_timeout(3600);print(P());ok('router on after light', 'דלוק' in P() or 'Up' in P())
    R('r','ip address 192.168.1.1 255.255.255.0');ok('ip change live', '192.168.1.1' in P() and '.254' not in P())
    ok('no page errors', not errs);print(errs)
session(body)
