from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const pc=make('pc',100,300),r1=make('rt',300,100);connect(pc,r1);r1.down={};window.D={pc,r1};iface(pc,0).ip='192.168.1.10';pc.gw='192.168.1.1';draw()}""")
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    R('r1','en;conf t;hostname R1;ip domain-name lab.com;crypto key generate rsa;username admin secret cisco;enable secret en1;int g0/0;ip address 192.168.1.1 255.255.255.0;no shut;exit;line vty 0 4;login local;transport input ssh;end')
    for l in ['ssh -l admin 192.168.1.1','cisco','enable','en1','conf t','hostname VIA-SSH','end','exit','exit']:
        pg.evaluate("l=>run(D.pc,l)",l)
    print(O('pc')[-600:]);print(pg.evaluate("()=>[D.r1.name,promptText(D.pc)]"))
    # errdisable recovery
    pg.evaluate("""()=>{const a=make('sw',500,300),b=make('sw',700,300);connect(a,b);D.a=a;D.b=b;draw()}""")
    R('a','en;conf t;int f0/1;spanning-tree bpduguard enable;end')
    R('b','en')
    pg.wait_for_timeout(300)
    R('a','show interfaces status err-disabled');print(O('a')[-300:])
    R('a','conf t;errdisable recovery cause bpduguard;errdisable recovery interval 30;end;show errdisable recovery');print(O('a')[-500:])
    # shorten: fake time
    pg.evaluate("()=>{for(const q in D.a.sw)if(D.a.sw[q].err)D.a.sw[q].errT=Date.now()-31000}")
    pg.wait_for_timeout(1500)
    print(pg.evaluate("()=>JSON.stringify(D.a.sw)"));print(O('a')[-300:])
    R('a','show run');print(O('a')[-300:])
    print(errs)
session(body)
