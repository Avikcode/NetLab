"""Tab: every word of every CCNA command completes (except names the user makes up), and whatever is offered really runs."""
import re
import ccna_list as CL
from ccna_no import NOT_ON,FIX
from h import session
bad=[]
NAMES=set('hostname interface line up unassigned Gateway RED default admin pass cisco SRV con IST IDT NTPKEY public private Lab Admin USER iso AuthPass PrivPass CONSOLE RADS TACS tftp flash sib ADMIN LAN users web WEB VOICE VIDEO TO-HQ NAMED PL RM TS CM IN FW VPN CCNA ARPACL VAM VACL Link to MGMT LAG ID SALES WORK ISP lanbase-routing'.split())
def body(pg,errs):
    def ck(n,ok,i=''):
        print('OK ' if ok else 'BAD',n,'' if ok else i)
        if not ok: bad.append(n)
    # every word completes; offered words are collected and run
    J="""([typ,mod,pre,cs])=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const a=make(typ,200,200);a.model=mod;R(a,'en'+(pre?';'+pre:''));const m=JSON.stringify(modes[a.id]),sv=JSON.stringify(S),out=[],seen=new Set(),no=[];
     const back=()=>{S=JSON.parse(sv);modes={};modes[a.id]=JSON.parse(m);logs={};return S.d[0]};
     for(const c of cs){const w=c.split(/\\s+/),d=back();
       for(let i=0;i<w.length;i++){const p=w.slice(0,i).join(' ')+(i?' ':'');
         if(/^[a-z][a-z-]+$/i.test(w[i])){let ok=0;for(let n=1;n<=w[i].length;n++){const r=tabDone(d,p+w[i].slice(0,n));if(r&&r.trim().split(' ').pop().toLowerCase()==w[i].toLowerCase()){ok=1;break}}if(!ok)out.push([p,w[i]])}
         const hd=helpDo(d,p+'x'),t=hd.c.trim().split(/\\s+/),wk=helpWalk(d,hd.m,t,t.length-1);if(wk)wk.more.forEach(x=>seen.add(p+x))}}
     for(const l of seen){if(/\\|/.test(l)||/^(debug|undebug|no debug)/.test(l))continue;const d=back();let t='';try{run(d,l);t=logs[d.id]||''}catch(e){t='CRASH '+e}
       if(/CRASH|Invalid input|Unknown command|Unrecognized/.test(t))no.push(l)}
     return [out,no,seen.size]}"""
    miss=set(); no=set(); n=0; seen=0
    for name,devs,pre,cl,_ in CL.SECTIONS:
        for dv in devs:
            typ,mod=('rt','2911') if dv=='R' else ('sw','2960' if dv=='2' else '3650')
            ls=[x for l in cl.split('\n') if l.strip() and not NOT_ON(dv,name,l.lstrip('~')) for x in FIX(dv,l.lstrip('~')).split(';')[:1]]
            n+=len(ls); o,r,s=pg.evaluate(J,[typ,mod,FIX(dv,pre),ls]); seen+=s
            miss|={(mod,name,p+w) for p,w in o if w not in NAMES}; no|={(mod,name,l) for l in r}
    ck(f'{n} commands: every word completes with Tab',not miss,sorted(miss)[:40]); ck(f'{seen} offered words are accepted',not no,'\n  '+'\n  '.join(map(str,sorted(no)[:90])))
    T="""([t,md,pre,ls])=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const a=make(t,200,200);a.model=md;if(pre)R(a,pre);return ls.map(l=>tabDone(a,l))}"""
    def tab(n,typ,mod,pre,cases): r=pg.evaluate(T,[typ,mod,pre,list(cases)]); w=[(k,x,v) for (k,v),x in zip(cases.items(),r) if x!=v]; ck(n,not w,w)
    tab('exec','rt','2911','en',{'sh':'show ','SHOW VER':'SHOW version ','show run | inc':'show run | include ','deb ip os':'deb ip ospf ','undeb ip ic':'undeb ip icmp ','show int gi':'show int GigabitEthernet ','copy run st':'copy run startup-config ','ping 1.1.1.1 rep':'ping 1.1.1.1 repeat ','ping 1.1.1.1 repeat 5 si':'ping 1.1.1.1 repeat 5 size ','s':None,'zz':None,'sh ':None,'':None,'show run | inc host':None})
    tab('configuration','rt','2911','en;conf t',{'int gi':'int GigabitEthernet ','int lo':'int Loopback ','do sh ip int b':'do sh ip int brief ','access-list 100 per':'access-list 100 permit ','access-list 100 permit t':'access-list 100 permit tcp ','access-list 100 permit tcp any h':'access-list 100 permit tcp any host ','access-list 100 permit tcp any any eq tel':'access-list 100 permit tcp any any eq telnet ','access-list 100 permit tcp any any est':'access-list 100 permit tcp any any established ','access-list 100 permit udp any any est':None,'access-list 10 permit h':'access-list 10 permit host ','access-list 10 permit tc':None,'alias exec s show ip int':'alias exec s show ip interface ','ip access-list ext':'ip access-list extended ','ip dhcp pool LA':None,'no ip addr':None})
    tab('named ACLs','rt','2911','en;conf t;ip access-list extended W',{'per':'permit ','permit tcp any any eq ww':'permit tcp any any eq www ','10 permit ic':'10 permit icmp ','permit icmp any any echo-':'permit icmp any any echo-reply '})
    tab('standard ACL','rt','2911','en;conf t;ip access-list standard W',{'permit ho':'permit host ','permit tc':None})
    tab('switch port','sw','2960','en;conf t;int f0/1',{'switchport mo':'switchport mode ','switchport trunk allowed vlan ad':'switchport trunk allowed vlan add ','switchport port-security violation res':'switchport port-security violation restrict ','spanning-tree bpdug':'spanning-tree bpduguard ','ip ospf':None})
    tab('PC','pc','','',{'ipc':'ipconfig ','ipconfig /al':'ipconfig /all ','ipconfig /ren':'ipconfig /renew ','tr':'tracert ','ping -':'ping -t ','arp -':None,'conf':None,'vl':None})
    # a completed interface name (with its space) works everywhere
    r=pg.evaluate("""()=>{const go=(t,md,pre,ls)=>ls.map(l=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const a=make(t,200,200);a.model=md;R(a,pre);logs[a.id]='';const x=l.replace(/~/,'');run(a,x);return /%|Invalid/.test(logs[a.id])?l+' => '+logs[a.id]:0}).filter(Boolean);
      return [go('rt','2911','en',['show interfaces GigabitEthernet 0/0','show ip interface GigabitEthernet 0/0','show running-config interface GigabitEthernet 0/0']),
       go('rt','2911','en;conf t',['interface GigabitEthernet 0/0','interface GigabitEthernet 0/0.10','interface Loopback 0','interface range GigabitEthernet 0/0 - 1','default interface GigabitEthernet 0/0','ip route 9.9.9.0 255.255.255.0 GigabitEthernet 0/0','ip nat inside source list 1 interface GigabitEthernet 0/0 overload','interface Tunnel 0']),
       go('rt','2911','en;conf t;router ospf 1',['passive-interface GigabitEthernet 0/0','no passive-interface GigabitEthernet 0/0']),
       go('sw','2960','en;conf t',['interface FastEthernet 0/1','interface range FastEthernet 0/1 - 3','interface Vlan 10','interface Port-channel 1','monitor session 1 source interface FastEthernet 0/1']),
       go('sw','2960','en',['show interfaces FastEthernet 0/1 switchport','show mac address-table interface FastEthernet 0/1'])].flat()}""")
    ck('completed interface names run',not r,r)
    # telnet from a PC: the words are of the router; nothing at the password
    r=pg.evaluate("""()=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const p=make('pc',1,400),r=make('rt',200,1);r.model='2911';connect(p,r);iface(p,0).ip='10.0.0.1';iface(p,0).mask='255.255.255.0';
      R(r,'en;conf t;int g0/0;ip address 10.0.0.254 255.255.255.0;no shutdown;exit;enable secret a;line vty 0 4;password b;login;end');run(p,'telnet 10.0.0.254');const o=[tabDone(p,'sh')];run(p,'b');o.push(tabDone(p,'sh'),tabDone(p,'conf'));const k=JSON.stringify(modes[r.id]);run(p,'enable');o.push(tabDone(p,'sh'));run(p,'a');run(p,'conf t');o.push(tabDone(p,'int gi'),k==JSON.stringify(modes[r.id]));return o}""")
    ck('telnet session',r==[None,'show ',None,None,'int GigabitEthernet ',True],r)
    # the ? list knows the same words
    r=pg.evaluate("""()=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const a=make('rt',1,1);a.model='2911';R(a,'en');return [qhelp(a,'show run | ?'),qhelp(a,'debug ip ?'),(R(a,'conf t'),qhelp(a,'access-list 100 permit ?')),qhelp(a,'interface g?')]}""")
    ck('? shows them too','include' in r[0] and 'ospf' in r[1] and 'tcp' in r[2] and 'GigabitEthernet' in r[3],r)
    # the real key
    pg.evaluate("()=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const a=make('rt',200,200);a.model='2911';R(a,'en;conf t');pick([a.id])}")
    pg.fill('#cmd','int gi'); pg.press('#cmd','Tab'); v=pg.input_value('#cmd'); pg.type('#cmd','0/0'); pg.press('#cmd','Enter')
    ck('the Tab key in the terminal',v=='int GigabitEthernet ' and pg.evaluate("()=>modes[S.d[0].id].m")=='i' and pg.evaluate("()=>document.activeElement.id")=='cmd',v)
    print('tabkey bad',len(bad)+len(errs),errs)
session(body)
