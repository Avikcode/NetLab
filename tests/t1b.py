from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const p1=make('pc',100,100),p2=make('pc',100,250),s=make('sw',250,150),r=make('rt',400,150);
    connect(p1,s);connect(p2,s);connect(s,r);window.D={p1,p2,s,r};
    iface(p1,0).ip='10.10.0.2';p1.gw='10.10.0.1';iface(p2,0).ip='10.20.0.2';p2.gw='10.20.0.1';
    window.PNG=(a,b)=>{logs[D[a].id]='';R(D[a],'ping '+b);return (logs[D[a].id]||'').includes('Reply')?'OK':'FAIL'};draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    P=lambda a,b:pg.evaluate("([a,b])=>PNG(a,b)",[a,b])
    R('s','en;conf t;int f0/1;sw mo ac;sw ac vl 10;ex;int f0/2;sw mo ac;sw ac vl 20;ex;int f0/3;sw mo tr;end')
    R('r','en;conf t;int g0/0;no shut;ex;int g0/0.10;encapsulation dot1q 10;ip address 10.10.0.1 255.255.255.0;ex;int g0/0.99;encapsulation dot1q 99 native;ip address 10.99.0.1 255.255.255.0;ex;int g0/0.20;enc dot1q 20;ip add 10.20.0.1 255.255.255.0;end')
    print('inter-vlan:',P('p1','10.20.0.2'))
    R('r','show run');print(pg.evaluate("logs[D.r.id].slice(-700)"))
    R('s','conf t;int f0/3;switchport trunk allowed vlan 10;end');print(pg.evaluate("JSON.stringify([D.s.sw,peers(D.r,0,20).map(x=>[x[0].name,x[2]]),peers(D.r,0,10).map(x=>[x[0].name,x[2]]),(D.r.sub||[]).map(x=>[x.p,x.v])])"));print('allowed 10 only: v10->v20',P('p1','10.20.0.2'),'(FAIL expected)',pg.evaluate("logs[D.p1.id].slice(-300)"),errs)
session(body)
