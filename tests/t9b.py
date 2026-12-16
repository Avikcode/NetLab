from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const a=make('rt',100,100),b=make('rt',300,100),b2=make('rt',300,300),c=make('rt',500,100),pa=make('pc',100,300),pc=make('pc',500,300);
    connect(a,b);connect(b,c);connect(a,b2);connect(b2,c);connect(a,pa);connect(c,pc);[a,b,b2,c].forEach(x=>x.down={});window.D={a,b,b2,c,pa,pc};
    iface(pa,0).ip='192.168.1.10';pa.gw='192.168.1.1';iface(pc,0).ip='192.168.3.10';pc.gw='192.168.3.1';draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    print(pg.evaluate("()=>S.l.map(l=>[l.a,l.ap,l.b,l.bp])"))
    # a.g0-b.g0 ; b.g1-c.g0 ; a.g1-b2.g0 ; b2.g1-c.g1 ; a.g2-pa ; c.g2-pc
    R('a','en;conf t;int g0/0;ip address 10.0.1.1 255.255.255.0;no shut;exit;int g0/1;ip address 10.0.2.1 255.255.255.0;no shut;exit;int g0/2;ip address 192.168.1.1 255.255.255.0;no shut;end')
    R('b','en;conf t;int g0/0;ip address 10.0.1.2 255.255.255.0;no shut;exit;int g0/1;ip address 10.0.3.2 255.255.255.0;no shut;end')
    R('b2','en;conf t;int g0/0;ip address 10.0.2.2 255.255.255.0;no shut;exit;int g0/1;ip address 10.0.4.2 255.255.255.0;no shut;end')
    R('c','en;conf t;int g0/0;ip address 10.0.3.3 255.255.255.0;no shut;exit;int g0/1;ip address 10.0.4.3 255.255.255.0;no shut;exit;int g0/2;ip address 192.168.3.1 255.255.255.0;no shut;end')
    # floating static default / LAN
    R('a','conf t;ip route 192.168.3.0 255.255.255.0 10.0.1.2;ip route 192.168.3.0 255.255.255.0 10.0.2.2 5;end')
    R('b','conf t;ip route 192.168.3.0 255.255.255.0 10.0.3.3;ip route 192.168.1.0 255.255.255.0 10.0.1.1;end')
    R('b2','conf t;ip route 192.168.3.0 255.255.255.0 10.0.4.3;ip route 192.168.1.0 255.255.255.0 10.0.2.1;end')
    R('c','conf t;ip route 192.168.1.0 255.255.255.0 10.0.3.2;ip route 192.168.1.0 255.255.255.0 10.0.4.2 5;end')
    R('a','show ip route static');o=O('a');print(o[-250:])
    print('primary up',pg.evaluate("()=>ping(D.pa,'192.168.3.10')"))
    R('a','conf t;int g0/0;shutdown;end;show ip route static');o=O('a');print(o[-250:])
    print('primary down (floating)',pg.evaluate("()=>ping(D.pa,'192.168.3.10')"))
    R('a','conf t;int g0/0;no shutdown;end');R('a','show ip route 192.168.3.0 255.255.255.0');print(O('a')[-300:])
    # OSPF + redistribute static + default always
    for n in ['a','b','b2','c']:R(n,'conf t;no ip route 192.168.3.0 255.255.255.0;no ip route 192.168.1.0 255.255.255.0;end')
    for n,nets in {'a':['10.0.1.0','10.0.2.0'],'b':['10.0.1.0','10.0.3.0'],'b2':['10.0.2.0','10.0.4.0'],'c':['10.0.3.0','10.0.4.0']}.items():
        R(n,'conf t;router ospf 1;'+';'.join(f'network {x} 0.0.0.255 area 0' for x in nets)+';end')
    R('a','conf t;router ospf 1;network 192.168.1.0 0.0.0.255 area 0;end')
    R('c','conf t;ip route 8.8.8.0 255.255.255.0 null0;router ospf 1;redistribute static subnets;default-information originate always;end')
    R('a','show ip route ospf');o=O('a');print(o[o.rfind('Router1# show ip route ospf'):][-600:])
    R('a','show ip protocols;show ip ospf');o=O('a');print(o[o.rfind('Router1# show ip protocols'):][:900])
    R('c','show run');o=O('c');print(o[o.rfind('Router4# show running'):][-500:])
    print(errs)
session(body)
