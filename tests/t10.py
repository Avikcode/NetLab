from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const r=make('rt',300,100),s=make('sw',300,250),p1=make('pc',100,400),p2=make('pc',400,400),sv=make('sv',600,400);
    connect(r,s);connect(s,p1);connect(s,p2);connect(s,sv);r.down={};window.D={r,s,p1,p2,sv};
    R(r,'en;conf t;int g0/0;ip address 192.168.1.1 255.255.255.0;no shut;end');
    iface(p1,0).ip='192.168.1.10';p1.gw='192.168.1.1';iface(p2,0).ip='192.168.1.11';p2.gw='192.168.1.1';iface(sv,0).ip='192.168.1.50';sv.gw='192.168.1.1';draw()}""")
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    names=pg.evaluate("()=>Object.values(D).map(d=>d.name)");print(names)
    for c in ['ping PC2','ping pc2','ping Server1','ping Router1','ping PC1','ping nosuch','ping PC2.local']:
        pg.evaluate("c=>run(D.p1,c)",c)
    pg.wait_for_timeout(3500)
    o=O('p1');print(o[-1800:])
    R('r','ping PC2');print(O('r')[-200:])
    R('r','conf t;ip host lab1 192.168.1.10;end;ping lab1;show hosts');print(O('r')[-700:])
    R('r','sh run | include ip host');print(O('r')[-100:])
    print(errs)
session(body)
