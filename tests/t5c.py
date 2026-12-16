from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const a=make('rt',100,100),b=make('rt',300,100),pc=make('pc',500,100);
    connect(a,b);connect(b,pc);window.D={a,b,pc};draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    R('a','en;conf t;int g0/0;ip address 10.0.0.1 255.255.255.0;no shutdown;exit;router ospf 1;network 10.0.0.0 0.0.0.255 area 0;end')
    R('b','en;conf t;int g0/0;ip address 10.0.0.2 255.255.255.0;no shutdown;exit;int g0/1;ip address 172.16.0.1 255.255.255.0;no shutdown;exit;router ospf 1;network 10.0.0.0 0.0.0.255 area 0;network 172.16.0.0 0.0.0.255 area 0;end')
    pg.wait_for_timeout(200)
    R('a','sh ip route');print(O('a')[-500:])
    R('a','conf t;int g0/0;bandwidth 10000;end;sh ip route');print(O('a')[-300:])
    R('a','conf t;int g0/0;ip ospf cost 5;end;sh ip route');print(O('a')[-300:])
    R('a','int g0/0;?');
    R('a','conf t;int g0/0;ip ospf ?');print(O('a')[-500:])
    print(errs)
session(body)
