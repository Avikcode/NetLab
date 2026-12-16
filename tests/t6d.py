from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};const r=make('rt',300,100),isp=make('rt',500,100);connect(r,isp);r.down={};isp.down={};window.D={r,isp};draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    R('r','en;conf t;int g0/0;ip address 203.0.113.1 255.255.255.252;no shutdown;exit;int g0/1;ip address 192.168.1.1 255.255.255.0;no shutdown;end')
    R('isp','en;conf t;int g0/0;ip address 203.0.113.2 255.255.255.252;no shutdown;end')
    for l in ['ping','','203.0.113.2','3','1500','4','y','203.0.113.1','','','','','','','n']:
        pg.evaluate("l=>run(D.r,l)",l)
    o=O('r');print(o[o.rfind('Router1# ping'):])
    print(pg.evaluate("()=>[promptText(D.r),modes[D.r.id].xp]"))
    for l in ['ping','','203.0.113.2','x']:
        pg.evaluate("l=>run(D.r,l)",l)
    o=O('r');print(o[o.rfind('Router1# ping'):])
    for l in ['ping','','203.0.113.2','','','','y','g0/1','','','','','','','']:
        pg.evaluate("l=>run(D.r,l)",l)
    o=O('r');print(o[o.rfind('Router1# ping'):])
    print(errs)
session(body)
