# 1.6.1: overlapping networks, port security with a fixed MAC, two windows, a failed save, model of exercise routers, Tab on a PC, phone device bar
import os,sys
from playwright.sync_api import sync_playwright
from h import HTML
bad=0
def T(n,got,want=True):
    global bad
    if got!=want: bad+=1; print('BAD',n,'got',got,'want',want)
NEW="S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const C=(d,c)=>{logs[d.id]='';c.split(';').forEach(x=>run(d,x));return logs[d.id]};const host=(x,ip)=>{const p=make('pc',x,300);iface(p,0).ip=ip;iface(p,0).mask='255.255.255.0';return p};"
with sync_playwright() as p:
    b=getattr(p,os.environ.get('NETLAB_BROWSER','chromium')).launch(); c=b.new_context(viewport={'width':1280,'height':720}); errs=[]
    c.route('**/*',lambda r:r.fulfill(body=HTML,content_type='text/html; charset=utf-8') if r.request.url=='http://app.test/' else r.abort())
    def page():
        g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.goto('http://app.test/'); return g
    a=page(); J=lambda n,js,want=True,g=None:T(n,(g or a).evaluate('()=>{'+NEW+js+'}'),want)
    R="const r=make('rt',1,1);C(r,'en;conf t;int g0/0;ip address 10.1.0.1 255.255.255.0;no shutdown');const ov=(c,n)=>{const t=C(r,c);return t.includes('overlaps with '+n)};"
    J('second port, no cable',R+"return [ov('int g0/1;ip address 10.1.0.7 255.255.255.0','GigabitEthernet0/0'),r.if[1]?.ip||'']",[True,''])
    J('wider mask',R+"return ov('int g0/1;ip address 10.1.9.9 255.255.0.0','GigabitEthernet0/0')")
    J('range of a smaller one',R+"return ov('int g0/1;ip address 10.1.0.130 255.255.255.128','GigabitEthernet0/0')")
    J('same port can change',R+"C(r,'ip address 10.1.0.2 255.255.255.0');return r.if[0].ip",'10.1.0.2')
    J('other network is fine',R+"C(r,'int g0/1;ip address 10.2.0.1 255.255.255.0');return r.if[1].ip",'10.2.0.1')
    J('after no ip address',R+"C(r,'no ip address;int g0/1;ip address 10.1.0.1 255.255.255.0');return r.if[1].ip",'10.1.0.1')
    J('sub-interfaces',R+"C(r,'int g0/1.10;encapsulation dot1q 10;ip address 10.10.0.1 255.255.255.0');return [ov('int g0/1.20;encapsulation dot1q 20;ip address 10.10.0.2 255.255.255.0','GigabitEthernet0/1.10'),ov('int g0/1.30;encapsulation dot1q 30;ip address 10.1.0.9 255.255.255.0','GigabitEthernet0/0')]",[True,True])
    J('sub-interface can change',R+"C(r,'int g0/1.10;encapsulation dot1q 10;ip address 10.10.0.1 255.255.255.0;ip address 10.10.0.2 255.255.255.0');return r.sub[0].ip",'10.10.0.2')
    J('loopback, secondary',R+"return [ov('int lo0;ip address 10.1.0.2 255.255.255.255','GigabitEthernet0/0'),ov('int g0/1;ip address 10.1.0.3 255.255.255.0 secondary','GigabitEthernet0/0')]",[True,True])
    J('SVI',"const z=make('sw',1,1);z.model='3650';C(z,'en;conf t;vlan 10;vlan 20;int vlan 10;ip address 10.0.0.1 255.255.255.0');return /overlaps with Vlan10/.test(C(z,'int vlan 20;ip address 10.0.0.2 255.255.255.0'))")
    P="const p=host(1,'10.0.0.1'),q=host(300,'10.0.0.2'),z=make('sw',150,100);connect(p,z);connect(q,z);const on='en;conf t;int f0/1;switchport mode access;switchport port-security;',st=()=>z.sw[0].err?'err':'up',m=macOf(p,0);"
    J('fixed MAC of another PC: blocked',P+"C(z,on+'switchport port-security mac-address 0011.2233.4455;end');return [ping(p,'10.0.0.2'),st()]",[False,'err'])
    J('fixed MAC of this PC: works',P+"C(z,on+'switchport port-security mac-address '+m+';end');const t=C(z,'show port-security interface f0/1');return [ping(p,'10.0.0.2'),st(),/Configured MAC Addresses +: 1/.test(t),/Total MAC Addresses +: 1/.test(t),/SecureConfigured/.test(C(z,'show port-security address'))]",[True,'up',True,True,True])
    J('maximum 2: fixed + learned',P+"C(z,on+'switchport port-security maximum 2;switchport port-security mac-address 0011.2233.4455;end');return [ping(p,'10.0.0.2'),C(z,'show port-security address').includes(m+'    SecureDynamic')]",[True,True])
    J('more fixed than the maximum',P+"return /has reached maximum limit/.test(C(z,on+'switchport port-security mac-address 0011.2233.4455;switchport port-security mac-address 0011.2233.4466'))")
    J('no mac-address',P+"C(z,on+'switchport port-security mac-address 0011.2233.4455;no switchport port-security mac-address 0011.2233.4455;end');return ping(p,'10.0.0.2')")
    J('learned one shows a MAC',P+"C(z,on+'end');ping(p,'10.0.0.2');const t=C(z,'show port-security interface f0/1');return t.includes('Last Source Address:Vlan   : '+m+':1')")
    J('show run keeps the basic line',P+"C(z,on+'switchport port-security mac-address 0011.2233.4455;end');return [/\\n switchport port-security\\n/.test(C(z,'show running-config interface f0/1')),/\\n switchport port-security\\n/.test(config(z)),/\\n switchport port-security mac-address 0011.2233.4455/.test(config(z))]",[True,True,True])
    J('every router shows its real model',"const o=[];EXS.forEach(x=>{S={d:[],l:[],n:1,t:[],v2:1};x.build();S.d.filter(d=>d.t=='rt').forEach(d=>{pick([d.id]);const s=document.querySelector('#side select[data-k=model]');if(s&&s.value!=(d.model||'2911'))o.push(x.id)})});return o",[])
    J('Tab on a PC',"const p=make('pc',1,1);return ['nets','rou','getm','ho','pa','who','ve','route p','ping','tr','he'].map(x=>tabDone(p,x))",['netstat ','route ','getmac ','hostname ','pathping ','whoami ','ver ','route print ','ping ','tracert ','help '])
    J('the PC knows every word that Tab gives',"const p=make('pc',1,1),v=make('sv',9,9),o=[];for(const d of [p,v])TABPC.forEach(([re,w])=>{const pre=['','ipconfig','arp','ssh','ping','route','netstat','getmac'].find(x=>re.test(x));w.filter(x=>!(x=='cls'&&d==v)).forEach(x=>{const g={pathping:' 10.0.0.1',ping:' 10.0.0.1',tracert:' 10.0.0.1',telnet:' 10.0.0.1',ssh:' -l a 10.0.0.1','-l':' a 10.0.0.1',route:' print'}[x]||'';const t=C(d,(pre+' '+x+g).trim());if(/not recognized|Unknown command/i.test(t))o.push(d.t+' '+pre+' '+x);delete modes[d.id]})});return o",[])
    # two windows of one browser
    a.evaluate("()=>{S={d:[],l:[],n:1,t:[],v2:1};T={l:[''],i:0,names:[]};make('pc',9,9).name='BASE';draw();save()}")
    w=page(); names="()=>S.d.map(d=>d.name).join()"
    a.evaluate("()=>{make('pc',9,9).name='A1';draw();save()}"); w.wait_for_timeout(150); T('second window follows',w.evaluate(names),'BASE,A1')
    w.evaluate("()=>{make('pc',9,9).name='B1';draw();save()}"); a.wait_for_timeout(150); T('first window follows',a.evaluate(names),'BASE,A1,B1')
    w.evaluate("()=>{T.l.push(JSON.stringify({d:[],l:[],n:1,v2:1}));go(T.l.length-1);make('rt',5,5).name='LAB2';draw();save()}"); a.wait_for_timeout(150)
    T('new lab appears, own lab stays',a.evaluate("()=>[T.l.length,T.i,S.d.length,document.querySelectorAll('#tabs .on').length]"),[2,0,3,1])
    # both changed while the event did not arrive
    a.evaluate("()=>{const e=mergeWindows;mergeWindows=()=>false;make('pc',1,1).name='A2';draw();mergeWindows=e}")
    w.evaluate("()=>{go(0)}"); w.wait_for_timeout(100)
    w.evaluate("()=>{window.keep=mergeWindows;mergeWindows=()=>false;make('pc',1,1).name='B2';save();mergeWindows=keep}"); a.wait_for_timeout(150)
    a.evaluate("()=>save()"); a.wait_for_timeout(200)
    al=a.evaluate("()=>JSON.parse(localStorage.getItem('netlab-tabs')).l.join()"); T('nothing is lost',[x in al for x in ('BASE','A1','B1','A2','B2','LAB2')],[True]*6)
    n=w.evaluate("async()=>{let k=0;const f=()=>k++;addEventListener('storage',f);await new Promise(r=>setTimeout(r,700));return k}"); T('windows do not answer each other for ever',n<3)
    a.close(); w.wait_for_timeout(100); w.close(); z=page(); T('after closing both',[x in z.evaluate("()=>T.l.join()") for x in ('A1','B1','A2','B2','LAB2')],[True]*5)
    # a save that fails
    z.evaluate("()=>{window.r0=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('q','QuotaExceededError')};save()}"); T('told that it is not saved',z.evaluate("()=>!!document.querySelector('#savefail')"))
    if os.environ.get('SHOT'): z.screenshot(path=os.environ['SHOT']+'/full.png')
    z.evaluate("()=>{Storage.prototype.setItem=r0;save()}"); T('gone when saved',z.evaluate("()=>!document.querySelector('#savefail')"))
    # phone: "more" does not cover the devices
    z.set_viewport_size({'width':390,'height':844}); z.evaluate("()=>{EXS.find(x=>x.id=='capstone').build();draw();pick([S.d.find(d=>d.t=='rt').id])}"); z.wait_for_timeout(200)
    T('phone: more covers nothing',z.evaluate("()=>{const m=document.querySelector('#palmore').getBoundingClientRect();return [...document.querySelectorAll('#palette [data-p]')].filter(x=>{const r=x.getBoundingClientRect();return r.bottom>m.top+1&&r.top<m.bottom-1}).length}"),0)
    if os.environ.get('SHOT'): z.screenshot(path=os.environ['SHOT']+'/phone.png')
    print('fixes161 bad',bad,errs); b.close()
