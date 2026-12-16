from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const r1=make('rt',100,100),r2=make('rt',300,100),r3=make('rt',500,100),sw=make('sw',300,250);
    connect(r1,sw);connect(r2,sw);connect(r3,sw);window.D={r1,r2,r3,sw};draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    role=lambda:pg.evaluate("()=>['r1','r2','r3'].map(n=>{const d=D[n];return n+':'+(S.odr[d.id+':0']?(S.odr[d.id+':0'].dr==d.id?'DR':S.odr[d.id+':0'].bdr==d.id?'BDR':'DRO'):'?')}).join(' ')")
    for i,n in enumerate(['r1','r2','r3'],1):
        R(n,f'en;conf t;int g0/0;ip address 10.0.0.{i} 255.255.255.0;no shutdown;exit;router ospf 1;network 10.0.0.0 0.0.0.255 area 0;end')
        pg.wait_for_timeout(100)
    print('initial',role())
    R('r3','conf t;int g0/0;ip ospf priority 200;end');pg.wait_for_timeout(100);print('prio200 nopreempt',role())
    R('r2','clear ip ospf process');pg.wait_for_timeout(100);print('clear DR r2',role())
    R('r1','clear ip ospf process');pg.wait_for_timeout(100);print('clear r1',role())
    R('r2','sh ip ospf neighbor');print(O('r2')[-400:])
    # cost route
    pg.evaluate("""()=>{const l=make('rt',300,400),pc=make('pc',300,500);D.l=l;D.pc=pc;connect(l,pc);}""")
    R('l','en;conf t;int g0/1;ip address 192.168.5.1 255.255.255.0;no shutdown;end')
    R('r1','conf t;int g0/1;ip address 192.168.5.2 255.255.255.0;no shutdown;end')
    print(pg.evaluate("()=>S.l.map(l=>[l.a,l.ap,l.b,l.bp])"))
    print(errs)
session(body)
