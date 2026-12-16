from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const pc=make('pc',100,300),r1=make('rt',300,100),r2=make('rt',500,100),s=make('sw',300,300);
    connect(pc,r1);connect(r1,r2);connect(r1,s);r1.down={};r2.down={};window.D={pc,r1,r2,s};
    iface(pc,0).ip='192.168.1.10';pc.gw='192.168.1.1';draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    print(pg.evaluate("()=>S.l.map(l=>[l.a,l.ap,l.b,l.bp])"))
    R('r1','en;conf t;hostname R1;ip domain-name lab.com;crypto key generate rsa;username admin secret cisco;enable secret en1;int g0/0;ip address 192.168.1.1 255.255.255.0;no shut;exit;int g0/1;ip address 10.0.0.1 255.255.255.0;no shut;exit;line vty 0 4;login local;transport input ssh;end')
    R('r2','en;conf t;hostname R2;ip domain-name lab.com;crypto key generate rsa;username admin secret cisco;int g0/0;ip address 10.0.0.2 255.255.255.0;no shut;exit;line vty 0 4;password tel;login;transport input telnet;end')
    for l in ['ssh -l admin 192.168.1.1','cisco','show ip interface brief','conf t','hostname NEWNAME','end','exit']:
        pg.evaluate("l=>run(D.pc,l)",l)
    print(O('pc')[-900:]);print(pg.evaluate("()=>[D.r1.name,modes[D.pc.id].rem]"))
    # from r1 telnet r2 
    for l in ['telnet 10.0.0.2','tel','en','show ip int brief','exit']:
        pg.evaluate("l=>run(D.r1,l)",l)
    print(O('r1')[-700:])
    # wrong
    for l in ['telnet 10.0.0.2','bad','bad','bad']:
        pg.evaluate("l=>run(D.r1,l)",l)
    print(O('r1')[-300:])
    pg.evaluate("l=>run(D.pc,l)",'ssh -l admin 10.0.0.2');print(O('pc')[-120:])
    print(errs)
session(body)
