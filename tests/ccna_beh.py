# פקודות ה-CCNA שיש להן השפעה אמיתית במעבדה: ACL, NAT לפי פורט, DHCP, HSRP, track, IPv6 ACL, קבצים, משתמשים, Port-channel
from h import session
BAD=[]
JS="""()=>{
const R=[]; const T=(n,ok,x)=>R.push([n,!!ok,ok?'':String(x??'').slice(0,300)]);
const fresh=()=>{S={d:[],l:[],n:1,t:[]};S.odr={};logs={};modes={}};
const mk=(t,n,m)=>{const d=make(t,200+S.d.length*120,200);d.name=n;if(m)d.model=m;return d};
const g=(d,c)=>c.split(';').forEach(k=>run(d,k)); const say=(d,c)=>{logs[d.id]='';run(d,c);return logs[d.id].split('\\n').slice(1).join('\\n')};
const host=(n,ip,gw,t)=>{const d=mk(t||'pc',n);d.if[0]={ip,mask:'255.255.255.0'};d.gw=gw;return d};
/* two LANs, two routers */
const net=()=>{fresh();const a=mk('rt','R1','2911'),b=mk('rt','R2','2911'),p=host('PC1','192.168.1.1','192.168.1.254'),q=host('PC2','192.168.1.2','192.168.1.254'),s=host('SRV','192.168.2.1','192.168.2.254','sv'),w=mk('sw','SW','2960');
 connect(a,b);connect(a,w);connect(w,p);connect(w,q);connect(b,s);
 g(a,'en;conf t;int g0/0;ip add 10.0.0.1 255.255.255.252;no shut;int g0/1;ip add 192.168.1.254 255.255.255.0;no shut;exit;ip route 0.0.0.0 0.0.0.0 10.0.0.2;end');
 g(b,'en;conf t;int g0/0;ip add 10.0.0.2 255.255.255.252;no shut;int g0/1;ip add 192.168.2.254 255.255.255.0;no shut;exit;ip route 192.168.1.0 255.255.255.0 10.0.0.1;end');return {a,b,p,q,s,w}};
let n=net(); T('base ping',ping(n.p,'192.168.2.1'));
g(n.a,'conf t;ip access-list extended WEB;permit tcp any host 192.168.2.1 eq www;permit icmp host 192.168.1.2 any echo;deny ip any any log;exit;int g0/1;ip access-group WEB in;end');
T('acl named: www ok',ping(n.p,'192.168.2.1','tcp',80)); T('acl: ssh blocked',!ping(n.p,'192.168.2.1','tcp',22)); T('acl: icmp blocked PC1',!ping(n.p,'192.168.2.1')); T('acl: icmp ok PC2',ping(n.q,'192.168.2.1'));
let o=say(n.a,'show access-lists'); T('acl show',/Extended IP access list WEB\\n    10 permit tcp any host 192.168.2.1 eq www \\(\\d+ match/.test(o)&&/30 deny ip any any log/.test(o),o);
g(n.a,'conf t;ip access-list extended WEB;no 30;5 permit icmp any any;end'); T('acl: line 5 inserted',ping(n.p,'192.168.2.1')); T('acl config order',/WEB\\n permit icmp any any\\n permit tcp/.test(config(n.a)),config(n.a));
o=say(n.a,'show ip access-lists WEB'); T('acl numbers',/5 permit icmp any any[\\s\\S]*10 permit/.test(o),o);
g(n.a,'conf t;int g0/1;no ip access-group WEB in;exit;access-list 101 permit tcp any any established;int g0/0;ip access-group 101 in;end'); T('established: tcp from inside ok',ping(n.p,'192.168.2.1','tcp',80)); T('established: tcp from outside blocked',!ping(n.s,'192.168.1.1','tcp',80)); T('established: ping blocked',!ping(n.p,'192.168.2.1'));
/* standard named + number */
n=net(); g(n.b,'conf t;access-list 10 deny host 192.168.1.1;access-list 10 permit any;int g0/1;ip access-group 10 out;end'); T('std acl',!ping(n.p,'192.168.2.1')&&ping(n.q,'192.168.2.1')); o=say(n.b,'sh access-lists 10'); T('std show',/Standard IP access list 10\\n    10 deny   192.168.1.1/.test(o),o);
/* port forwarding + PAT */
n=net(); g(n.a,'conf t;access-list 1 permit 192.168.1.0 0.0.0.255;ip nat inside source list 1 interface g0/0 overload;ip nat inside source static tcp 192.168.1.1 80 10.0.0.1 8080;int g0/1;ip nat inside;int g0/0;ip nat outside;end;'); g(n.b,'conf t;no ip route 192.168.1.0 255.255.255.0 10.0.0.1;end');
T('PAT ping',ping(n.p,'192.168.2.1')); T('port forward 8080',ping(n.s,'10.0.0.1','tcp',8080)); o=say(n.a,'sh ip nat tr'); T('nat table',/tcp  10.0.0.1:8080      192.168.1.1:80/.test(o),o);
/* secondary address */
n=net(); g(n.a,'conf t;int g0/1;ip address 172.20.0.254 255.255.255.0 secondary;end'); n.q.if[0].ip='172.20.0.5';n.q.gw='172.20.0.254'; T('secondary address',ping(n.q,'172.20.0.254')&&ping(n.q,'192.168.1.1')); T('secondary config',/ip address 192.168.1.254 255.255.255.0\\n ip address 172.20.0.254 255.255.255.0 secondary/.test(config(n.a)),config(n.a));
/* IPv6 ACL */
n=net(); g(n.a,'conf t;ipv6 unicast-routing;int g0/0;ipv6 address 2001:db8:2::1/64;int g0/1;ipv6 address 2001:db8:1::254/64;exit;ipv6 route ::/0 2001:db8:2::2;end'); g(n.b,'conf t;ipv6 unicast-routing;int g0/0;ipv6 address 2001:db8:2::2/64;exit;ipv6 route 2001:db8:1::/64 2001:db8:2::1;end'); n.p.ip6='2001:db8:1::1';n.p.gw6='2001:db8:1::254';
T('ipv6 ping',ping6(n.p,'2001:db8:2::2')); g(n.a,'conf t;ipv6 access-list V6;deny ipv6 any host 2001:db8:2::2;permit ipv6 any any;exit;int g0/1;ipv6 traffic-filter V6 in;end'); T('ipv6 acl blocks',!ping6(n.p,'2001:db8:2::2')); T('ipv6 acl permits',ping6(n.p,'2001:db8:2::1'));
o=say(n.a,'show ipv6 access-list'); T('ipv6 acl show',/IPv6 access list V6\\n    deny ipv6 any host 2001:db8:2::2 sequence 10/i.test(o),o);
/* HSRP with track, IOS output */
fresh(); { const a=mk('rt','R1','2911'),b=mk('rt','R2','2911'),w=mk('sw','SW','2960'),p=host('PC','192.168.1.1','192.168.1.254'),x=mk('rt','ISP','2911'); connect(a,w);connect(b,w);connect(w,p);connect(a,x);
 g(a,'en;conf t;int g0/0;ip add 192.168.1.252 255.255.255.0;no shut;standby 1 ip 192.168.1.254;standby 1 priority 110;standby 1 preempt;standby 1 track g0/1 20;int g0/1;ip add 10.0.0.1 255.255.255.0;no shut;end'); g(b,'en;conf t;int g0/0;ip add 192.168.1.253 255.255.255.0;no shut;standby 1 ip 192.168.1.254;standby 1 preempt;end'); g(x,'en;conf t;int g0/0;no shut;end');
 o=say(a,'show standby brief'); T('hsrp active',/Gi0\\/0 +1 +110 P Active +local +192.168.1.253 +192.168.1.254/.test(o),o); g(x,'conf t;int g0/0;shut;end'); o=say(a,'sh standby brief'); T('hsrp track takes over',/ 90 +P Standby/.test(o),o); o=say(b,'sh standby'); T('hsrp show',/State is Active[\\s\\S]*0000.0c07.ac01/.test(o),o); T('gateway answers',ping(p,'192.168.1.254')); }
/* ip sla + tracked default route */
n=net(); g(n.a,'conf t;ip sla 1;icmp-echo 192.168.2.254;frequency 10;exit;ip sla schedule 1 life forever start-time now;track 1 ip sla 1 reachability;exit;no ip route 0.0.0.0 0.0.0.0 10.0.0.2;ip route 192.168.2.0 255.255.255.0 10.0.0.2;ip route 8.8.8.0 255.255.255.0 10.0.0.2 track 1;end');
fresh(); { const a=mk('rt','A','2911'),b=mk('rt','B','2911');connect(a,b);g(a,'en;conf t;int g0/0;ip add 10.0.0.1 255.255.255.0;no shut;exit;ip sla 1;icmp-echo 10.0.0.2;exit;ip sla schedule 1 life forever start-time now;track 1 ip sla 1 reachability;exit;ip route 8.8.8.0 255.255.255.0 10.0.0.2 track 1;end');g(b,'en;conf t;int g0/0;ip add 10.0.0.2 255.255.255.0;no shut;end');
 T('tracked route in',/8.8.8.0/.test(say(a,'sh ip route'))); g(b,'conf t;int g0/0;ip add 10.0.0.77 255.255.255.0;end'); T('tracked route out',!/8.8.8.0/.test(say(a,'sh ip route'))); T('track down',/Down/.test(say(a,'show track brief')),say(a,'show track')); }
/* DHCP on L3 switch + reservation */
fresh(); { const s=mk('sw','S','3650'),p=mk('pc','P1'),q=mk('pc','P2');connect(s,p);connect(s,q);g(s,'en;conf t;vlan 10;exit;int range f0/1 - 2;switchport mode access;switchport access vlan 10;exit;ip routing;int vlan 10;ip add 192.168.10.254 255.255.255.0;no shut;exit;ip dhcp excluded-address 192.168.10.1 192.168.10.9;ip dhcp pool L;network 192.168.10.0 /24;default-router 192.168.10.254;dns-server 8.8.8.8;exit;ip dhcp pool RES;host 192.168.10.77 255.255.255.0;client-identifier 01'+mac(q,0).replace(/\\./g,'').replace(/^(..)/,'$1.')+';end');
 dhcp(p);dhcp(q);T('dhcp on L3 switch',p.if[0].ip=='192.168.10.10'&&p.gw=='192.168.10.254',JSON.stringify(p.if)+p.gw);T('dhcp reservation',q.if[0].ip=='192.168.10.77',JSON.stringify(q.if)+config(s).slice(-900));
 g(s,'conf t;int vlan 10;shutdown;end');T('SVI shutdown',!ping(p,'192.168.10.254'));g(s,'conf t;int vlan 10;no shutdown;end');T('SVI up',ping(p,'192.168.10.254'));g(s,'conf t;no service dhcp;end');p.if[0].ip='';dhcp(p);T('no service dhcp',!p.if[0].ip||/^169/.test(p.if[0].ip),p.if[0].ip) }
/* files on TFTP, replace */
n=net(); g(n.a,'copy running-config tftp:;192.168.2.1;backup'); T('tftp upload',n.s.files?.backup,logs[n.a.id].slice(-300)); g(n.a,'conf t;hostname CHANGED;end;copy tftp://192.168.2.1/backup running-config;'); T('tftp restore',n.a.name=='R1',n.a.name+logs[n.a.id].slice(-300)); g(n.a,'copy run flash:good;;conf t;hostname X;no ip route 0.0.0.0 0.0.0.0 10.0.0.2;end;configure replace flash:good;y'); T('configure replace',n.a.name=='R1'&&n.a.routes.length==1,n.a.name+logs[n.a.id].slice(-300)); T('dir',/good/.test(say(n.a,'dir'))); g(n.a,'copy run tftp:;9.9.9.9;x'); T('tftp unreachable',/Timed out/.test(logs[n.a.id].slice(-200)));
/* users, vty */
n=net(); g(n.b,'conf t;username ann secret a1;username bob privilege 15 secret b2;enable secret z;line vty 0 15;login local;transport input ssh telnet;end'); T('two users',/username ann[\\s\\S]*username bob|username bob[\\s\\S]*username ann/.test(config(n.b))); T('vty 5 15',/line vty 5 15\\n[\\s\\S]*login local/.test(config(n.b)),config(n.b).slice(-300));
g(n.a,'telnet 10.0.0.2;ann;a1'); T('telnet first user',/R2>$/.test(promptText(n.a)),promptText(n.a)+logs[n.a.id].slice(-200)); g(n.a,'exit;telnet 10.0.0.2;bob;b2'); T('telnet privilege 15',/R2#$/.test(promptText(n.a)),promptText(n.a)+logs[n.a.id].slice(-200)); g(n.a,'exit;telnet 10.0.0.2;ann;b2'); T('wrong password',!/R2/.test(promptText(n.a)),promptText(n.a));
/* port-channel interface */
fresh(); { const a=mk('sw','A','2960'),b=mk('sw','B','2960');connect(a,b);connect(a,b);for(const x of [a,b])g(x,'en;conf t;vlan 10;exit;int range f0/1 - 2;channel-group 1 mode active;exit;int po1;switchport mode trunk;switchport trunk allowed vlan 1,10;end'); T('po members follow',a.sw[0].mode=='trunk'&&a.sw[1].mode=='trunk',JSON.stringify(a.sw)); T('po config',/interface Port-channel1\\n switchport trunk allowed vlan 1,10\\n switchport mode trunk|interface Port-channel1\\n switchport mode trunk/.test(config(a)),config(a)); T('po summary',/Po1\\(SU\\)/.test(say(a,'sh etherchannel summary')),say(a,'sh etherchannel summary')); T('int po in show',/Port-channel1 is up/.test(say(a,'sh int po1')),say(a,'sh int po1')); }
/* modes, abbreviations, errors, help */
n=net(); g(n.a,'conf t;policy-map P;class class-default'); T('nested prompt',promptText(n.a)=='R1(config-pmap-c)#',promptText(n.a)); g(n.a,'bandwidth percent 30;exit'); T('exit one level',promptText(n.a)=='R1(config-pmap)#',promptText(n.a)); g(n.a,'int g0/0'); T('jump to interface',promptText(n.a)=='R1(config-if g0/0)#',promptText(n.a)); g(n.a,'end');
o=say(n.a,'sh ip int br'); T('sh ip int br',/OK\\? Method/.test(o),o); o=say(n.a,'sh run | s policy'); T('section',/policy-map P\\n class class-default\\n  bandwidth percent 30/.test(o),o);
g(n.a,'conf t;ip domain-lookup;no ip domain lookup'); T('no ip domain lookup',/^no ip domain-lookup/m.test(config(n.a))); o=say(n.a,'access-list 101 permit tcp any foo'); T('caret',/^ +\\^\\n% Invalid/.test(o)&&o.indexOf('^')==('R1(config)# access-list 101 permit tcp any ').length,o); g(n.a,'router ospf 1'); o=say(n.a,'?'); T('help router',/passive-interface/.test(o)&&!/bandwidth percent/.test(o),o.slice(0,200)); g(n.a,'end');
g(n.a,'conf t;alias exec sib show ip interface brief;end'); T('alias',/Method/.test(say(n.a,'sib'))); g(n.a,'conf t;ip sla 5;icmp-echo 1.1.1.1;end'); o=say(n.a,'sh run'); T('sla nested config',/ip sla 5\\n icmp-echo 1.1.1.1/.test(o),o.slice(-500)); T('line order',/line con 0[\\s\\S]*line aux 0[\\s\\S]*line vty 0 4/.test(o));
/* VRRP, GLBP, CDP/LLDP off, syslog level, IPv6 and DHCP client on a 3650, sub-interface ACL, default interface */
for(const k of ['vrrp','glbp']){ fresh(); const a=mk('rt','R1','2911'),b=mk('rt','R2','2911'),w=mk('sw','SW','2960'),p=host('PC','192.168.1.1','192.168.1.254');connect(a,w);connect(b,w);connect(w,p);
 g(a,'en;conf t;int g0/0;ip add 192.168.1.252 255.255.255.0;no shut;'+k+' 1 ip 192.168.1.254;'+k+' 1 priority 120;end');g(b,'en;conf t;int g0/0;ip add 192.168.1.253 255.255.255.0;no shut;'+k+' 1 ip 192.168.1.254;end');
 T(k+' gateway',ping(p,'192.168.1.254')); T(k+' roles',/Master|Active/.test(say(a,'show '+k+' brief')),say(a,'show '+k+' brief')); g(a,'conf t;int g0/0;shut;end'); T(k+' failover',ping(p,'192.168.1.254'),say(b,'show '+k+' brief')) }
n=net(); T('cdp sees R2',/R2/.test(say(n.a,'sh cdp nei'))); g(n.b,'conf t;no cdp run;end'); T('no cdp run',!/^R2/m.test(say(n.a,'sh cdp nei')),say(n.a,'sh cdp nei')); T('cdp not enabled',/CDP is not enabled/.test(say(n.b,'sh cdp nei')),say(n.b,'sh cdp nei'));
g(n.a,'conf t;lldp run;end');g(n.b,'conf t;lldp run;end'); T('lldp run',/R2/.test(say(n.a,'sh lldp nei')),say(n.a,'sh lldp nei')); g(n.b,'conf t;int g0/0;no lldp transmit;end'); T('no lldp transmit',!/^R2/m.test(say(n.a,'sh lldp nei')),say(n.a,'sh lldp nei'));
fresh(); { const r=mk('rt','R','2911'),s=mk('sw','S','3650'),p=mk('pc','P');connect(r,s);connect(s,p);g(r,'en;conf t;ipv6 unicast-routing;int g0/0;ip add 10.5.0.254 255.255.255.0;ipv6 address 2001:db8:9::1/64;no shut;exit;ip dhcp pool A;network 10.5.0.0 255.255.255.0;end');
 g(s,'en;conf t;ip routing;ipv6 unicast-routing;int vlan 1;ip address dhcp;no shut;end'); T('SVI dhcp',s.svi?.[1]?.ip=='10.5.0.1'&&/ip address dhcp/.test(config(s)),JSON.stringify(s.svi)+logs[s.id].slice(-300)); T('SVI dhcp ping',ping(s,'10.5.0.254'));
 g(s,'conf t;int vlan 1;ipv6 address 2001:db8:9::2/64;end'); T('ipv6 on SVI',ping6(s,'2001:db8:9::1')); g(s,'conf t;default interface f0/1;end'); T('default interface',!/no switchport/.test(config(s))) }
fresh(); { const r=mk('rt','R','2911'),w=mk('sw','S','2960'),p=host('P','192.168.10.1','192.168.10.254'),q=host('Q','192.168.20.1','192.168.20.254');connect(r,w);connect(w,p);connect(w,q);
 g(w,'en;conf t;vlan 10,20;exit;int f0/1;switchport mode trunk;int f0/2;switchport mode access;switchport access vlan 10;int f0/3;switchport mode access;switchport access vlan 20;end'); g(r,'en;conf t;int g0/0;no shut;int g0/0.10;encapsulation dot1Q 10;ip add 192.168.10.254 255.255.255.0;int g0/0.20;encapsulation dot1Q 20;ip add 192.168.20.254 255.255.255.0;end');
 T('roas',ping(p,'192.168.20.1')); g(r,'conf t;ip access-list extended B;deny icmp 192.168.10.0 0.0.0.255 any;permit ip any any;exit;int g0/0.10;ip access-group B in;end'); T('ACL on sub-interface',!ping(p,'192.168.20.1')); T('ACL only there',config(r).split('interface g0/0.10')[1].split('interface')[0].includes('access-group B in')&&!config(r).split('interface g0/0.20')[1].split('interface')[0].includes('access-group'),config(r)); g(r,'conf t;int g0/0.10;shutdown;end'); g(r,'conf t;int g0/0.10;no ip access-group B in;end'); T('sub-interface shutdown',!ping(p,'192.168.20.1')); g(r,'conf t;int g0/0.10;no shutdown;end'); T('sub-interface up',ping(p,'192.168.20.1')) }
/* save + reload keeps everything */
g(n.a,'wr'); const c1=config(n.a); run(n.a,'reload'); T('reload keeps config',config(n.a)==c1,''); { const d=JSON.parse(JSON.stringify(n.a)); T('config survives save',config(d)==c1); }
return R}"""
def body(pg,errs):
    for n,ok,x in pg.evaluate(JS):
        if not ok: BAD.append(n); print('BAD ',n,'|',x)
    if errs: BAD.append('errors'); print('errors',errs)
session(body)
print('ccna_beh bad',len(BAD),BAD)
