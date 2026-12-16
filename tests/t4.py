from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const a=make('sw',200,100),b=make('sw',100,300),c=make('sw',300,300),p=make('pc',200,400);
    connect(a,b);connect(b,c);connect(c,a);connect(p,c);window.D={a,b,c,p};draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    R('a','en;sh spanning-tree');print(O('a')[-1300:])
    R('b','en;sh spanning-tree summary');print(O('b')[-900:])
    R('b','conf t;spanning-tree vlan 1 root primary;end;sh spanning-tree vlan 1');print(O('b')[-1200:])
    R('a','en;show spanning-tree vlan 1');print(O('a')[-900:])
    R('c','en;sh spanning-tree');print(O('c')[-700:])
    pg.screenshot(path='stp1.png')
    # bpduguard
    R('a','conf t;int f0/1;spanning-tree bpduguard enable;end;sh int status');print(O('a')[-900:])
    R('a','conf t;spanning-tree vlan 1 priority 100;end');print(O('a')[-250:])
    R('a','show run');print(O('a')[-700:],errs)
session(body)
