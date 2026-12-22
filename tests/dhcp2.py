# no ip dhcp excluded-address / no ip dhcp pool / clear ip dhcp binding
from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const r=make('rt',300,100),s=make('sw',300,250),p1=make('pc',100,400),p2=make('pc',400,400);
    connect(r,s);connect(s,p1);connect(s,p2);r.down={};window.D={r,s,p1,p2};
    R(r,'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;exit;ip dhcp excluded-address 192.168.1.1 192.168.1.9;ip dhcp excluded-address 192.168.1.250 192.168.1.254;ip dhcp pool LAN;network 192.168.1.0 255.255.255.0;default-router 192.168.1.254;end')}""")
    E=lambda js:pg.evaluate("()=>"+js)
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    ok=lambda name,v:print(('ok   ' if v else 'FAIL ')+name)
    ok('first lease skips excluded', E("dhcp(D.p1)")=='DHCP: 192.168.1.10')
    R('r','conf t;no ip dhcp excluded-address 192.168.1.1 192.168.1.9;end')
    ok('exclusion removed', E("D.r.excl.length")==1 and 'excluded-address 192.168.1.1 ' not in E("String(config(D.r))"))
    ok('new lease uses freed range', E("dhcp(D.p2)")=='DHCP: 192.168.1.1')
    R('r','show ip dhcp binding');ok('binding shows both', '192.168.1.10' in E("logs[D.r.id]") and '192.168.1.1 ' in E("logs[D.r.id]"))
    R('r','clear ip dhcp binding 192.168.1.10');ok('clear one', E("D.r.binds.length")==1)
    R('r','clear ip dhcp binding 10.9.9.9');ok('clear missing says so', 'not in binding table' in E("logs[D.r.id]"))
    R('r','clear ip dhcp binding *');ok('clear all', E("D.r.binds.length")==0)
    ok('pc keeps ip after clear', E("D.p1.if[0].ip")=='192.168.1.10')
    R('r','conf t;clear ip dhcp binding *');ok('clear invalid in config', 'Invalid input' in E("logs[D.r.id]").split('\\n')[-1] or 'Invalid input' in E("logs[D.r.id]")[-200:])
    R('r','end;conf t;no ip dhcp pool NOPE');ok('no pool missing', 'does not exist' in E("logs[D.r.id]")[-100:])
    R('r','no ip dhcp pool LAN;end');ok('no pool', E("(D.r.pools||[]).length")==0)
    ok('renew fails without pool', 'failed' in E("dhcp(D.p1)"))
    ok('no page errors', not errs);print(errs)
session(body)
