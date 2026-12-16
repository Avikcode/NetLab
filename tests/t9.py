from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const a=make('rt',100,100),b=make('rt',300,100),c=make('rt',500,100),pa=make('pc',100,300),pc=make('pc',500,300);
    connect(a,b);connect(b,c);connect(a,pa);connect(c,pc);[a,b,c].forEach(x=>x.down={});window.D={a,b,c,pa,pc};
    iface(pa,0).ip='192.168.1.10';pa.gw='192.168.1.1';iface(pc,0).ip='192.168.3.10';pc.gw='192.168.3.1';draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    print(pg.evaluate("()=>S.l.map(l=>[l.a,l.ap,l.b,l.bp])"))
    # links: a.g0 - b.g0 ; b.g1 - c.g0 ; a.g1 - pa ; c.g1 - pc
    R('a','en;conf t;int g0/0;ip address 10.0.12.1 255.255.255.0;no shut;exit;int g0/1;ip address 192.168.1.1 255.255.255.0;no shut;end')
    R('b','en;conf t;int g0/0;ip address 10.0.12.2 255.255.255.0;no shut;exit;int g0/1;ip address 10.0.23.2 255.255.255.0;no shut;end')
    R('c','en;conf t;int g0/0;ip address 10.0.23.3 255.255.255.0;no shut;exit;int g0/1;ip address 192.168.3.1 255.255.255.0;no shut;end')
    # static
    R('a','conf t;ip route 192.168.3.0 255.255.255.0 10.0.12.2;ip route 10.0.23.0 255.255.255.0 g0/0;ip route 192.168.3.0 255.255.255.0 10.0.12.2 200 name BACKUP;end;show ip route')
    o=O('a');print(o[o.rfind('Router1# show ip route'):])
    R('b','conf t;ip route 192.168.1.0 255.255.255.0 10.0.12.1;ip route 192.168.3.0 255.255.255.0 10.0.23.3;end')
    R('c','conf t;ip route 0.0.0.0 0.0.0.0 10.0.23.2;end')
    print('ping static',pg.evaluate("()=>[ping(D.pa,'192.168.3.10'),ping(D.pc,'192.168.1.10')]"))
    R('a','show ip route 192.168.3.10;show ip route static');o=O('a');print(o[o.rfind('Router1# show ip route 192'):][:900])
    R('a','show run | include ip route');o=O('a');print(o[o.rfind('Router1# show running-config'):][:500])
    # clear statics, use RIP
    for n in 'abc':R(n,'conf t;no ip route 192.168.3.0 255.255.255.0 10.0.12.2;no ip route 192.168.3.0 255.255.255.0;no ip route 192.168.1.0 255.255.255.0;end')
    R('a','conf t;router rip;version 2;network 10.0.0.0;network 192.168.1.0;passive-interface g0/1;no auto-summary;end')
    R('b','conf t;router rip;version 2;network 10.0.0.0;no auto-summary;end')
    R('c','conf t;router rip;version 2;network 10.0.0.0;network 192.168.3.0;passive-interface g0/1;no auto-summary;end')
    R('c','conf t;no ip route 0.0.0.0 0.0.0.0;end')
    print('ping rip',pg.evaluate("()=>[ping(D.pa,'192.168.3.10'),ping(D.pc,'192.168.1.10')]"))
    R('a','show ip route;show ip protocols;show ip rip database');o=O('a');print(o[o.rfind('Router1# show ip route'):][:2600])
    # EIGRP replace
    for n in 'abc':R(n,'conf t;no router rip;end')
    R('a','conf t;router eigrp 100;network 10.0.12.0 0.0.0.255;network 192.168.1.0;no auto-summary;eigrp router-id 1.1.1.1;end')
    R('b','conf t;router eigrp 100;network 10.0.0.0;no auto-summary;end')
    R('c','conf t;router eigrp 100;network 10.0.23.0 0.0.0.255;network 192.168.3.0;no auto-summary;end')
    print('ping eigrp',pg.evaluate("()=>[ping(D.pa,'192.168.3.10'),ping(D.pc,'192.168.1.10')]"))
    R('a','show ip route;show ip eigrp neighbors;show ip eigrp topology;show ip route eigrp');o=O('a');print(o[o.rfind('Router1# show ip route'):][:3200])
    R('a','show run');o=O('a');print(o[o.rfind('Router1# show running'):])
    print(errs)
session(body)
