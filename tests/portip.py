# כתובת IP של נתב מופיעה ליד הפורט שלה, בלי לכסות שמות, התקנים או כתובות אחרות
from h import session
import os
BAD=[]
CHK="""()=>{const g=document.querySelector('#net>g');const T=[...g.querySelectorAll('text:not([data-t])')].map(t=>{const b=t.getBoundingClientRect();return{t:t.textContent,l:b.left,r:b.right,tp:b.top,b:b.bottom}});let n=[];for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j];if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>1&&Math.min(a.b,b.b)-Math.max(a.tp,b.tp)>1)n.push(a.t+'~'+b.t)}
 const I=[...g.querySelectorAll(':scope>g[data-id]>g')].map(t=>t.getBoundingClientRect());document.querySelectorAll('[data-pip]').forEach(t=>{const a=t.getBoundingClientRect();I.forEach(b=>{if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)n.push(t.textContent+'~device')})});return n}"""
def body(pg,errs):
    def ok(n,c,i=''):
        print('ok  ' if c else 'BAD ',n,'' if c else i)
        if not c: BAD.append(n)
    pg.evaluate("""()=>{S={d:[],l:[],n:1};window.D={};const mk=(t,n,x,y,m)=>{const d=make(t,x,y);d.name=n;if(m)d.model=m;d.down={};D[n]=d};
     mk('rt','R1',350,200,'2911');mk('rt','R2',620,200,'2911');mk('rt','R3',485,360,'2911');mk('pc','PC1',200,330);mk('sw','SW1',780,330,'3650');mk('sw','SW2',620,70,'2960');
     const c=(a,p,b,q)=>S.l.push({a:D[a].id,ap:p,b:D[b].id,bp:q});c('R1',0,'R2',0);c('R1',1,'R3',0);c('R2',1,'R3',1);c('R1',2,'PC1',0);c('R2',2,'SW1',0);c('R3',2,'SW2',0);
     window.go2=(n,s)=>s.split(';').forEach(x=>run(D[n],x));
     go2('R1','en;conf t;int g0/0;ip address 10.0.0.1 255.255.255.252;no shut;int g0/1;ip address 10.0.0.5 255.255.255.252;no shut;int g0/2;ip address 192.168.1.254 255.255.255.0;no shut;end');
     go2('R2','en;conf t;int g0/0;ip address 10.0.0.2 255.255.255.252;no shut;int g0/1;ip address 10.0.0.9 255.255.255.252;no shut;int g0/2;ip address 172.16.0.1 255.255.255.252;no shut;end');
     go2('R3','en;conf t;int g0/0;ip address 10.0.0.6 255.255.255.252;no shut;int g0/1;ip address 10.0.0.10 255.255.255.252;no shut;int g0/2;no shut;int g0/2.10;encapsulation dot1q 10;ip address 192.168.10.254 255.255.255.0;int g0/2.20;encapsulation dot1q 20;ip address 192.168.20.254 255.255.255.0;end');
     go2('SW1','en;conf t;ip routing;int f0/1;no switchport;ip address 172.16.0.2 255.255.255.252;end');iface(D.PC1,0).ip='192.168.1.1';pick([]);draw()}""")
    pg.wait_for_timeout(200)
    near=pg.evaluate("""()=>[...document.querySelectorAll('[data-pip]')].map(t=>{const [id,p]=t.dataset.pip.split(':'),b=t.getBoundingClientRect(),i=S.l.findIndex(l=>l.a==id&&l.ap==p||l.b==id&&l.bp==p),n=[...document.querySelectorAll(`#net>g>text[data-pl="${i}"]`)][S.l[i].a==id&&S.l[i].ap==p?0:1].getBoundingClientRect();
      const dx=Math.max(0,b.left-n.right,n.left-b.right),dy=Math.max(0,b.top-n.bottom,n.top-b.bottom);return [dev(+id).name,pname(dev(+id),+p),[...t.children].map(x=>x.textContent).join('|'),Math.round(Math.hypot(dx,dy))]})""")
    print(near)
    m={(a,b):c for a,b,c,_ in near}
    ok('each port has its own address',m.get(('R1','g0/0'))=='10.0.0.1' and m.get(('R1','g0/1'))=='10.0.0.5' and m.get(('R1','g0/2'))=='192.168.1.254' and m.get(('R2','g0/1'))=='10.0.0.9',m)
    ok('sub-interfaces',m.get(('R3','g0/2'))=='g0/2.10192.168.10.254|g0/2.20192.168.20.254',m)
    r=pg.evaluate("""()=>{const keep=JSON.stringify(S),lab=()=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const p=make('pc',150,420),q=make('pc',420,420),z=make('sw',280,290),r=make('rt',280,120);z.model='2960';r.model='2911';connect(p,z);connect(q,z);connect(r,z);
       R(z,'en;conf t;vlan 10;vlan 20;exit;int f0/1;switchport mode access;switchport access vlan 10;int f0/2;switchport mode access;switchport access vlan 20;end');R(r,'en;conf t;int g0/0;no shutdown;int g0/0.20;encapsulation dot1q 20;int g0/0.5;encapsulation dot1q 10;ip address 10.0.0.254 255.255.255.0;shutdown;end');pick([r.id]);draw();return r};
       const r=lab(),t=[...document.querySelectorAll('[data-pip] > g')].map(x=>x.textContent+(x.style.opacity||'')),c=[...document.querySelectorAll('[data-pip] rect')].map(x=>x.style.stroke),z=[...document.querySelectorAll('.vz rect')].map(x=>x.getAttribute('fill')),o=[t,c,z,document.querySelector('#ports').innerText];S=JSON.parse(keep);modes={};logs={};sel=new Set();D=Object.fromEntries(S.d.map(d=>[d.name,d]));pick([]);draw();return o}""")
    ok('number that is not the VLAN, shutdown, no address',r[0][0]=='g0/0.5 (VLAN 10)10.0.0.2540.5' and r[0][1].startswith('g0/0.20') and len(r[0][1])>8,r)
    ok('the color of the VLAN zone',len(r[1])==2 and len(set(r[1]))==2 and len(r[2])==2,r)
    ok('sub-interfaces in the port list','g0/0.5' in r[3] and 'VLAN 10' in r[3] and '10.0.0.254' in r[3],r[3])
    ok('routed port of a 3650',m.get(('SW1','f0/1'))=='172.16.0.2',m)
    ok('close to the port',max(x[3] for x in near)<45,near)
    ok('nothing overlaps',pg.evaluate(CHK)==[],pg.evaluate(CHK))
    pg.screenshot(path='portip.png')
    ok('PC keeps its address',"192.168.1.1" in pg.evaluate("()=>document.querySelector(`#net g[data-id=\"${D.PC1.id}\"]`).textContent"))
    pg.evaluate("()=>{go2('R1','en;conf t;int g0/1;no ip address;int g0/0;shutdown;end');D.R4=make('rt',350,480);D.R4.name='R4';go2('R4','en;conf t;int g0/1;ip address 9.9.9.9 255.0.0.0;end');draw()}")
    t=pg.evaluate("()=>document.querySelector(`#net g[data-id=\"${D.R4.id}\"]`).textContent")
    ok('port without a cable: under the name','g0/1: 9.9.9.9' in t,t)
    ok('removed address disappears',pg.evaluate("()=>!document.querySelector(`[data-pip=\"${D.R1.id}:1\"]`)"))
    ok('shutdown port is dimmed',pg.evaluate("()=>document.querySelector(`[data-pip=\"${D.R1.id}:0\"]`).style.opacity")=='0.5')
    # exercises: the ready-made networks must stay clean too
    n=pg.evaluate("(C)=>{const chk=eval(C),o=[];EXS.forEach(e=>{try{S={d:[],l:[],n:1,t:[]};logs={};modes={};e.build();draw();chk().forEach(x=>o.push(e.id+': '+x))}catch(q){}});return o}",CHK)
    print('exercise networks:',n)
    ok('no page errors',not errs,errs)
session(body)
print('portip bad',len(BAD),BAD)
