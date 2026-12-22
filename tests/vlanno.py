# no switchport access vlan -> port back to VLAN 1
from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const s=make('sw',300,250),p1=make('pc',100,400),p2=make('pc',400,400);connect(s,p1);connect(s,p2);window.D={s,p1,p2};
    iface(p1,0).ip='192.168.1.1';iface(p1,0).mask='255.255.255.0';iface(p2,0).ip='192.168.1.2';iface(p2,0).mask='255.255.255.0';
    R(s,'en;conf t;vlan 10;exit;int f0/1;switchport mode access;switchport access vlan 10;end')}""")
    E=lambda js:pg.evaluate("()=>"+js)
    R=lambda c:pg.evaluate("c=>R(D.s,c)",c)
    ok=lambda name,v:print(('ok   ' if v else 'FAIL ')+name)
    ok('in vlan 10', E("D.s.sw[0].vlan")==10)
    ok('no ping across vlans', not E("ping(D.p1,'192.168.1.2')"))
    R('conf t;int f0/1;no switchport access vlan;end')
    ok('no error', 'Invalid' not in E("logs[D.s.id]"))
    ok('back to vlan 1', E("D.s.sw[0].vlan")==None)
    ok('run-config clean', 'access vlan 10' not in E("String(config(D.s))"))
    R('show vlan brief');ok('show vlan: Fa0/1 in vlan 1', 'Fa0/1' in E("logs[D.s.id].split('\\n').filter(l=>/^1 /.test(l)).join(' ')"))
    ok('ping works again', bool(E("ping(D.p1,'192.168.1.2')")))
    R('conf t;int range f0/1 - 2;switchport access vlan 10;no switchport access vlan 10;end')
    ok('range + vlan arg', E("[D.s.sw[0].vlan,D.s.sw[1].vlan]")==[None,None])
    ok('no page errors', not errs);print(errs)
session(body)
