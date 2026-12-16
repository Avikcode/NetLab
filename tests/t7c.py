from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const r=make('rt',300,100),s1=make('sw',300,250),s2=make('sw',500,250),pc1=make('pc',200,400),pc2=make('pc',400,400),rogue=make('rt',600,400);
    connect(r,s1);connect(s1,s2);connect(s1,pc1);connect(s2,pc2);connect(s2,rogue);r.down={};rogue.down={};window.D={r,s1,s2,pc1,pc2,rogue};draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    for n in ['s1','s2','rogue']:R(n,'en')
    R('rogue','conf t;int g0/0;ip address 192.168.1.99 255.255.255.0;no shut;exit;ip dhcp pool Q;network 192.168.1.0 255.255.255.0;default-router 192.168.1.99;end')
    print('rogue only, no snooping:',pg.evaluate("()=>dhcp(D.pc1)"))
    for n in ['s1','s2']:R(n,'conf t;ip dhcp snooping;ip dhcp snooping vlan 1;end')
    print('snooping, nothing trusted:',pg.evaluate("()=>dhcp(D.pc1)"),pg.evaluate("()=>dhcp(D.pc2)"))
    R('s1','conf t;int f0/2;ip dhcp snooping trust;end');R('s2','conf t;int f0/1;ip dhcp snooping trust;end')
    print('uplinks trusted, rogue untrusted:',pg.evaluate("()=>dhcp(D.pc1)"),pg.evaluate("()=>dhcp(D.pc2)"))
    R('r','en;conf t;int g0/0;ip address 192.168.1.1 255.255.255.0;no shut;exit;ip dhcp pool P;network 192.168.1.0 255.255.255.0;default-router 192.168.1.1;end')
    R('s1','conf t;int f0/1;ip dhcp snooping trust;end')
    print('with router trusted:',pg.evaluate("()=>[dhcp(D.pc1),dhcp(D.pc2)]"))
    R('s1','show ip dhcp snooping binding');print(O('s1')[-500:])
    R('s2','conf t;int f0/2;ip dhcp snooping trust;end');print('rogue trusted:',pg.evaluate("()=>[dhcp(D.pc1),dhcp(D.pc2)]"))
    print(errs)
session(body)
