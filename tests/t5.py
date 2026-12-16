from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const r1=make('rt',100,100),r2=make('rt',300,100),r3=make('rt',500,100),sw=make('sw',300,250);
    connect(r1,sw);connect(r2,sw);connect(r3,sw);window.D={r1,r2,r3,sw};draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    pg.evaluate("()=>{const p=n=>ports(D[n]);}")
    print(pg.evaluate("()=>S.l.map(l=>[l.a,l.ap,l.b,l.bp])"))
    for i,n in enumerate(['r1','r2','r3'],1):
        R(n,f'en;conf t;int g0/0;ip address 10.0.0.{i} 255.255.255.0;no shutdown;exit;router ospf 1;network 10.0.0.0 0.0.0.255 area 0;end')
    pg.wait_for_timeout(300)
    for n in ['r1','r2','r3']:
        R(n,'sh ip ospf neighbor');print(n,O(n)[-420:])
    R('r1','sh ip ospf interface brief');print(O('r1')[-400:])
    R('r1','sh ip ospf interface g0/0');print(O('r1')[-900:])
    # priority: r3 -> 200 ; no preempt
    R('r3','conf t;int g0/0;ip ospf priority 200;end;clear ip ospf process')
    R('r2','sh ip ospf neighbor');print('after prio',O('r2')[-420:])
    R('r1','conf t;int g0/0;ip ospf priority 0;end;sh run');print(O('r1')[-600:])
    # timer mismatch
    R('r2','conf t;int g0/0;ip ospf hello-interval 5;end;sh ip ospf neighbor');print('mismatch',O('r2')[-300:])
    R('r2','conf t;int g0/0;no ip ospf hello-interval;ip ospf dead-interval 40;end')
    # cost
    R('r1','conf t;int g0/0;bandwidth 100000;end;show ip ospf interface brief');print(O('r1')[-300:])
    R('r1','conf t;router ospf 1;auto-cost reference-bandwidth 1000;end;show ip ospf interface brief');print(O('r1')[-400:])
    print(errs)
session(body)
