# כתובת רשת / broadcast / שמורה: נחסמת במחשב (שדה ו-ipconfig) ובממשק של נתב
import os
from h import session
bad=[]
def body(pg,errs):
    def ck(n,ok,i=''):
        print('OK ' if ok else 'BAD',n,'' if ok else i)
        if not ok: bad.append(n)
    E=pg.evaluate
    E("()=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};window.PCX=make('pc',300,200);pick([PCX.id]);draw()}")
    ip=lambda:E("PCX.if[0]?.ip||''"); mask=lambda:E("PCX.if[0]?.mask||''"); err=lambda:pg.locator('#iperr').inner_text() if pg.locator('#iperr').count() else ''
    def put(k,v): pg.fill('#side input[data-k=%s]'%k,v); pg.press('#side input[data-k=%s]'%k,'Tab')
    put('ip','192.168.10.5'); ck('good address saved',ip()=='192.168.10.5' and not err(),ip())
    put('ip','192.168.10.0'); ck('network address refused',ip()=='192.168.10.5' and '192.168.10.1' in err() and '192.168.10.254' in err(),(ip(),err()))
    if os.environ.get('SHOT'): pg.screenshot(path=os.environ['SHOT'])
    put('ip','192.168.10.255'); ck('broadcast refused',ip()=='192.168.10.5' and 'broadcast' in err(),err())
    for a in ('0.0.0.5','127.0.0.1','224.0.0.5'): put('ip',a); ck('reserved '+a,ip()=='192.168.10.5' and err())
    put('ip','192.168.10.1'); ck('.1 allowed, message gone',ip()=='192.168.10.1' and not err())
    put('ip','192.168.10.64'); put('mask','255.255.255.192'); ck('mask that makes it the network',mask()=='255.255.255.0' and err(),(mask(),err())); put('mask','255.255.255.0'); ck('mask back',not err() and mask()=='255.255.255.0')
    put('ip','10.0.1.0'); ck('10.0.1.0/24 refused',ip()=='192.168.10.64'); put('mask','255.255.0.0'); ck('10.0.1.0/16 is a host',ip()=='10.0.1.0' and mask()=='255.255.0.0' and not err(),(ip(),mask(),err()))
    put('ip',''); ck('can be cleared',ip()=='' and not err())
    E("()=>{R(PCX,'ipconfig 192.168.10.0 255.255.255.0')}"); ck('ipconfig refused',ip()=='' and '192.168.10.1' in E("logs[PCX.id]"))
    E("()=>{R(PCX,'ipconfig 192.168.10.7 255.255.255.0 192.168.10.254')}"); ck('ipconfig ok',ip()=='192.168.10.7')
    r=E("""()=>{const r=make('rt',500,200),o=[];R(r,'en;conf t;int g0/0;ip address 192.168.10.254 255.255.255.0');const T=(c,re,ip)=>{logs[r.id]='';run(r,c);if(!re.test(logs[r.id])||r.if[0].ip!=ip)o.push([c,logs[r.id]])};
      T('ip address 192.168.10.0 255.255.255.0',/Bad mask \\/24 for address 192.168.10.0/,'192.168.10.254');T('ip add 192.168.10.255 255.255.255.0',/Bad mask \\/24/,'192.168.10.254');T('ip address 10.0.0.0 255.255.255.254',/^(?!.*Bad)/,'10.0.0.0');T('ip address 10.0.0.1 255.255.255.252',/^(?!.*Bad)/,'10.0.0.1');return o}"""); ck('router',not r,r)
    print('badip bad',len(bad)+len(errs),errs)
session(body)
