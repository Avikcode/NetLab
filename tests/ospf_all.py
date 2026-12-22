# OSPF: כל הפקודות עם השפעה אמיתית - אזורים, stub/NSSA, range, virtual-link, חיצוניים, סוגי רשת, MTU, סוויץ' L3
from h import session
import os
BAD=[]
JS="""()=>{
 window.T={};
 window.lab=(devs,links)=>{S.d=[];S.l=[];S.odr={};logs={};modes={};devs.forEach(([t,n,m],i)=>{const d=lnew(t,n,150+i*150,200+(i%2)*120);if(m)d.model=m;T[n]=d});
  links.forEach(([a,p,b,q])=>S.l.push({a:T[a].id,ap:p,b:T[b].id,bp:q}))};
 window.go=(n,s)=>s.split(';').forEach(c=>c&&run(T[n],c));
 window.sh=(n,c)=>{modes[T[n].id]={m:'#',p:0};logs[T[n].id]='';run(T[n],c);return (logs[T[n].id]||'').split('\\n').slice(1).join('\\n')};
 window.cf=(n,s)=>{logs[T[n].id]='';go(n,'end;en;conf t;'+s+';end');return logs[T[n].id]};
 window.rt=(n)=>ribOf(T[n]).filter(e=>/^O/.test(e.proto)).map(e=>e.proto+' '+e.net+'/'+maskLen(e.mask)+' ['+e.ad+'/'+e.metric+'] '+e.nh).sort();
}"""
def body(pg,errs):
    pg.evaluate(JS)
    E=pg.evaluate
    def ok(name,cond,info=''):
        print('ok  ' if cond else 'BAD ',name,'' if cond else info)
        if not cond: BAD.append(name)
    def rt(n): return E('n=>rt(n)',n)
    def cf(n,s): return E('([n,s])=>cf(n,s)',[n,s])
    def sh(n,c): return E('([n,c])=>sh(n,c)',[n,c])
    has=lambda n,s: any(x.startswith(s) for x in rt(n))
    # R1 -(area1)- R2 -(area0)- R3 -(area2)- R4 -(area3)- R5
    def chain():
        E("()=>lab([['rt','R1'],['rt','R2'],['rt','R3'],['rt','R4'],['rt','R5']],[['R1',0,'R2',0],['R2',1,'R3',0],['R3',1,'R4',0],['R4',1,'R5',0]])")
        for i,(a,b) in enumerate([(None,1),(1,0),(0,2),(2,3),(3,None)],1):
            s=f'int lo 0;ip address {i}.{i}.{i}.{i} 255.255.255.255;'
            if a is not None: s+=f'int g0/0;ip address 10.0.{i-1}.2 255.255.255.0;no shutdown;'
            if b is not None: s+=f"int g0/{0 if i==1 else 1};ip address 10.0.{i}.1 255.255.255.0;no shutdown;"
            s+='router ospf 1;'
            if a is not None: s+=f'network 10.0.{i-1}.0 0.0.0.255 area {a};'
            if b is not None: s+=f'network 10.0.{i}.0 0.0.0.255 area {b};'
            cf(f'R{i}',s)
        cf('R1','int lo 1;ip address 172.16.1.1 255.255.255.0;int lo 2;ip address 172.16.2.1 255.255.255.0;router ospf 1;network 172.16.0.0 0.0.255.255 area 1')
    chain()
    ok('IA routes',has('R1','O IA 10.0.2.0/24 [110/2]') and has('R4','O IA 172.16.1.1/32 [110/4]'),rt('R4'))
    ok('area 3 is cut off without area 0',not has('R1','O IA 10.0.4.0') and not has('R5','O'),rt('R5'))
    cf('R3','router ospf 1;area 2 virtual-link 4.4.4.4'); cf('R4','router ospf 1;area 2 virtual-link 3.3.3.3')
    ok('virtual link joins area 3',has('R1','O IA 10.0.4.0/24') and has('R5','O IA 172.16.1.1/32'),[rt('R1'),rt('R5')])
    ok('show virtual-links','OSPF_VL0 to router 4.4.4.4 is up' in sh('R3','show ip ospf virtual-links'))
    cf('R2','router ospf 1;area 1 range 172.16.0.0 255.255.0.0')
    ok('area range',has('R3','O IA 172.16.0.0/16') and not has('R3','O IA 172.16.1.1'),rt('R3'))
    cf('R2','router ospf 1;area 1 range 172.16.0.0 255.255.0.0 not-advertise'); ok('range not-advertise',not has('R3','O IA 172.16'),rt('R3'))
    cf('R2','router ospf 1;no area 1 range 172.16.0.0 255.255.0.0'); ok('no area range',has('R3','O IA 172.16.1.1/32'),rt('R3'))
    # external
    cf('R3','ip route 50.0.0.0 255.0.0.0 null0;ip route 60.1.0.0 255.255.0.0 null0;router ospf 1;redistribute static')
    ok('without subnets only classful',has('R1','O E2 50.0.0.0/8 [110/20]') and not has('R1','O E2 60.1'),rt('R1'))
    o=cf('R3','router ospf 1;redistribute static'); ok('classful message','% Only classful networks will be redistributed' in o,o)
    cf('R3','router ospf 1;redistribute static subnets metric 50 metric-type 1'); ok('E1 metric grows',has('R1','O E1 60.1.0.0/16 [110/52]'),rt('R1'))
    ok('running-config redistribute',' redistribute static metric 50 metric-type 1 subnets' in sh('R3','show running-config'))
    ok('O E1 in the table','O E1' in sh('R1','show ip route ospf'),sh('R1','show ip route ospf'))
    d=sh('R1','show ip ospf database'); ok('LSDB types',all(x in d for x in ['Router Link States (Area 1)','Net Link States (Area 1)','Summary Net Link States (Area 1)','Summary ASB Link States (Area 1)','Type-5 AS External Link States']),d)
    ok('LSDB external detail','Metric Type: 1' in sh('R1','show ip ospf database external'))
    ok('border-routers','ABR' in sh('R1','show ip ospf border-routers') and 'I 3.3.3.3' in sh('R1','show ip ospf border-routers'),sh('R1','show ip ospf border-routers'))
    # stub
    o=cf('R1','router ospf 1;area 1 stub'); ok('stub mismatch drops the neighbor','FULL to DOWN' in o and not rt('R1'),o)
    o=cf('R2','router ospf 1;area 1 stub'); ok('stub: default instead of external','LOADING to FULL' in o and has('R1','O IA 0.0.0.0/0 [110/2]') and not has('R1','O E') and has('R1','O IA 10.0.2.0'),rt('R1'))
    ok('O*IA','O*IA' in sh('R1','show ip route'),sh('R1','show ip route'))
    cf('R2','router ospf 1;area 1 stub no-summary;area 1 default-cost 9'); ok('totally stub',rt('R1')==['O IA 0.0.0.0/0 [110/10] 10.0.1.2'],rt('R1'))
    for r in ('R1','R2'): cf(r,'router ospf 1;no area 1 stub;area 1 nssa')
    cf('R1','ip route 70.0.0.0 255.0.0.0 null0;router ospf 1;redistribute static subnets')
    ok('nssa: N2 inside, E2 outside',has('R2','O N2 70.0.0.0/8') and has('R3','O E2 70.0.0.0/8') and not has('R1','O E'),[rt('R2'),rt('R3'),rt('R1')])
    cf('R2','router ospf 1;area 1 nssa default-information-originate'); ok('nssa default',has('R1','O N2 0.0.0.0/0'),rt('R1'))
    o=cf('R1','router ospf 1;area 0 stub'); ok('area 0 cannot be stub','Backbone can not be configured as stub area' in o,o)
    # default, distance, filter
    chain(); cf('R3','router ospf 1;default-information originate'); ok('no default route, nothing sent',not has('R2','O E2 0.0.0.0'))
    cf('R3','router ospf 1;default-information originate always metric 30'); ok('default always metric',has('R2','O E2 0.0.0.0/0 [110/30]'),rt('R2'))
    cf('R3','router ospf 1;no default-information originate'); ok('no default-information',not has('R2','O E2'))
    cf('R3','router rip;version 2;network 9.0.0.0;exit;int lo 9;ip address 9.9.9.9 255.255.255.0;router ospf 1;redistribute rip subnets'); ok('redistribute rip',has('R1','O E2 9.9.9.0/24'),rt('R1'))
    cf('R3','router ospf 1;no redistribute rip'); ok('no redistribute rip',not has('R1','O E2'))
    cf('R2','router ospf 1;distance ospf intra-area 91 inter-area 92'); ok('distance ospf',has('R2','O 172.16.1.1/32 [91/') and 'distance ospf intra-area 91 inter-area 92' in sh('R2','show run'),rt('R2'))
    cf('R2','router ospf 1;no distance;exit;access-list 5 deny 172.16.0.0 0.0.255.255;access-list 5 permit any;router ospf 1;distribute-list 5 in'); ok('distribute-list in',not has('R2','O 172.16') ,rt('R2'))
    cf('R2','router ospf 1;no distribute-list 5 in;max-metric router-lsa'); ok('max-metric',has('R1','O IA 10.0.2.0/24 [110/2]') or has('R3','O IA 172.16.1.1/32 [110/65537]'),rt('R3'))
    cf('R2','router ospf 1;no max-metric router-lsa')
    # interface settings on R1-R2
    nb=lambda n: sh(n,'show ip ospf neighbor')
    cf('R1','int g0/0;ip ospf network point-to-point'); ok('type mismatch: FULL without routes','FULL' in nb('R1') and not rt('R1'),[nb('R1'),rt('R1')])
    cf('R2','int g0/0;ip ospf network point-to-point'); ok('p2p both sides','FULL/  -' in nb('R1') and has('R1','O IA 10.0.2.0'),nb('R1'))
    for r in ('R1','R2'): cf(r,'int g0/0;ip ospf network non-broadcast')
    ok('nbma needs neighbor','FULL' not in nb('R1'),nb('R1'))
    cf('R1','router ospf 1;neighbor 10.0.1.2'); ok('nbma with neighbor','FULL' in nb('R1') and 'Hello 30, Dead 120' in sh('R1','show ip ospf interface g0/0'),nb('R1'))
    for r in ('R1','R2'): cf(r,'int g0/0;no ip ospf network')
    cf('R1','int g0/0;ip mtu 1400'); ok('mtu mismatch','EXSTART' in nb('R1') and not rt('R1'),nb('R1'))
    cf('R1','int g0/0;ip ospf mtu-ignore'); ok('mtu-ignore','FULL' in nb('R1'),nb('R1'))
    cf('R1','int g0/0;ip ospf dead-interval minimal hello-multiplier 4'); ok('fast hello mismatch','FULL' not in nb('R1'))
    cf('R2','int g0/0;ip ospf dead-interval minimal hello-multiplier 3'); ok('fast hello','FULL' in nb('R1') and 'Hello 250 msec, Dead 1' in sh('R1','show ip ospf interface g0/0'),sh('R1','show ip ospf interface g0/0'))
    cf('R1','int g0/0;ip ospf shutdown'); ok('interface shutdown',not rt('R1')); cf('R1','int g0/0;no ip ospf shutdown')
    cf('R1','router ospf 1;shutdown'); ok('process shutdown',not rt('R1') and '1.1.1.1' not in nb('R2')); cf('R1','router ospf 1;no shutdown'); ok('process up again',has('R1','O IA'))
    for r in ('R1','R2'): cf(r,'int g0/0;ip ospf authentication message-digest;ip ospf message-digest-key 1 md5 cisco')
    ok('md5','FULL' in nb('R1') and 'Cryptographic' in sh('R1','show ip ospf interface g0/0')); cf('R1','int g0/0;no ip ospf message-digest-key 1;ip ospf message-digest-key 1 md5 other'); ok('md5 wrong key','FULL' not in nb('R1'))
    # process id, config, no router ospf
    chain(); o=cf('R1','router ospf 5'); ok('second process is explained','router ospf 1' in o,o)
    cf('R1','no router ospf 1;router ospf 5;router-id 11.11.11.11;network 10.0.1.1 0.0.0.0 area 0.0.0.1'); c=sh('R1','show run')
    ok('process 5 and dotted area','router ospf 5' in c and ' network 10.0.1.1 0.0.0.0 area 0.0.0.1' in c and ' router-id 11.11.11.11' in c and has('R1','O IA'),[c,rt('R1')])
    ok('show ip ospf 5','"ospf 5" with ID 11.11.11.11' in sh('R1','show ip ospf 5') and 'is not running' in sh('R1','show ip ospf 1'))
    ok('subnet mask instead of wildcard','network 10.0.1.0 0.0.0.255 area 1' in (cf('R1','router ospf 5;network 10.0.1.0 255.255.255.0 area 1') and sh('R1','show run')))
    cf('R1','no router ospf 5'); ok('no router ospf','router ospf' not in sh('R1','show run') and not rt('R1') and sh('R1','show ip protocols').count('ospf')==0)
    # running-config of everything comes back the same after pasting it
    cf('R2','router ospf 1;auto-cost reference-bandwidth 1000;area 1 range 172.16.0.0 255.255.0.0 cost 7;area 1 authentication;passive-interface default;no passive-interface g0/0;timers throttle spf 5 10 20;maximum-paths 2;summary-address 9.0.0.0 255.0.0.0;log-adjacency-changes detail;int g0/1;ip ospf cost 7;ip ospf priority 3;ip ospf hello-interval 5;ip ospf transmit-delay 2')
    a=E("()=>cfgOspfRouter(T.R2).concat(cfgOspfIf(T.R2,1))"); cf('R2','no router ospf 1;int g0/1;no ip ospf cost;no ip ospf priority;no ip ospf hello-interval;no ip ospf transmit-delay')
    i=a.index(' ip ospf transmit-delay 2') if ' ip ospf transmit-delay 2' in a else 0
    E("a=>{const i=a.findIndex(l=>/^ ip ospf/.test(l));cf('R2',a.slice(0,i).join(';')+';int g0/1;'+a.slice(i).join(';'))}",a); b=E("()=>cfgOspfRouter(T.R2).concat(cfgOspfIf(T.R2,1))")
    ok('running-config round trip',a==b and i>0,[a,b])
    # L3 switch: SVI and routed port
    E("()=>lab([['sw','SW','3650'],['rt','R1'],['pc','PC1'],['pc','PC2'],['rt','R2']],[['SW',0,'PC1',0],['SW',1,'R1',0],['R1',1,'PC2',0],['SW',2,'R2',0]])")
    E("()=>{T.PC1.if[0]={ip:'192.168.10.1',mask:'255.255.255.0'};T.PC1.gw='192.168.10.254';T.PC2.if[0]={ip:'192.168.20.1',mask:'255.255.255.0'};T.PC2.gw='192.168.20.254'}")
    o=cf('SW','router ospf 1'); ok('needs ip routing','IP routing not enabled' in o,o)
    cf('SW','vlan 10;exit;int f0/1;switchport mode access;switchport access vlan 10;int vlan 10;ip address 192.168.10.254 255.255.255.0;exit;ip routing;int f0/2;no switchport;ip address 10.0.0.1 255.255.255.252;router ospf 1;router-id 9.9.9.9;network 192.168.10.0 0.0.0.255 area 0;network 10.0.0.0 0.0.0.3 area 0;passive-interface vlan 10')
    o=cf('R1','int g0/0;ip address 10.0.0.2 255.255.255.252;no shutdown;int g0/1;ip address 192.168.20.254 255.255.255.0;no shutdown;router ospf 1;network 0.0.0.0 255.255.255.255 area 0'); ok('neighbor message','Nbr 9.9.9.9 on GigabitEthernet0/0 from LOADING to FULL' in o,o)
    ok('L3 switch routes',has('SW','O 192.168.20.0/24') and has('R1','O 192.168.10.0/24'),[rt('SW'),rt('R1')])
    ok('ping PC to PC through the L3 switch',E("()=>!!ping(T.PC1,'192.168.20.1')&&!!ping(T.PC2,'192.168.10.1')"))
    ok('packet path',E("()=>{const p=pktPlan(T.PC1,'192.168.20.1');return (p.segs||p).length}")==3,E("()=>JSON.stringify(pktPlan(T.PC1,'192.168.20.1')).slice(0,400)"))
    cf('SW','vlan 30;exit;int f0/3;switchport mode access;switchport access vlan 30;int vlan 30;ip address 10.3.0.1 255.255.255.0;ip ospf 1 area 0;ip ospf priority 200;ip ospf cost 4'); cf('R2','int g0/0;ip address 10.3.0.2 255.255.255.0;no shutdown;ip ospf 1 area 0')
    ok('OSPF on an SVI',has('R2','O 192.168.20.0/24') and 'Vlan30' in sh('SW','show ip ospf neighbor') and 'Vl30' in sh('SW','show ip ospf interface brief'),sh('SW','show ip ospf interface brief'))
    c=sh('SW','show run'); ok('switch running-config',all(x in c for x in ['no switchport','router ospf 1','passive-interface Vlan10',' ip ospf priority 200',' ip ospf cost 4']) and c.index('interface Vlan30')<c.index('router ospf'),c)
    cf('SW','int f0/2;switchport'); ok('back to a switch port',not has('SW','O 192.168.20'))
    E("()=>lab([['sw','S2','2960']],[])"); ok('2960 refuses',"Invalid input" in cf('S2','router ospf 1'))
    E("()=>lab([['rt','R1']],[])"); cf('R1','int g0/0;ip address 10.0.0.1 255.255.255.0;no ip address'); ok('no ip address',not E("()=>T.R1.if[0].ip") and 'ip address 10.0.0.1' not in sh('R1','show run'))
    ok('short show commands','Codes:' in sh('R1','sh ip ro') and '(empty)' not in sh('R1','sh ip ro') and 'Invalid' not in sh('R1','sh ip prot'),sh('R1','sh ip prot'))
    o=cf('R1','router ospf'); ok('router ospf without a number says what is missing','% Incomplete command.' in o and 'router ospf 1' in o,o)
    o=cf('R1','router ospf ?;ro os 1'); ok('router ospf ? and ro os 1','<1-65535>  Process ID' in o and 'Ambiguous' not in o,o)
    E("()=>lab([['rt','R1'],['rt','R2']],[['R1',0,'R2',0]])"); o=cf('R1','router ospf 1;network 10.0.0.0 0.0.0.3 area 0'); ok('no address yet: the command is accepted and explained','NORTRID' in o and 'no shutdown' in o and 'network 10.0.0.0 0.0.0.3 area 0' in sh('R1','show run'),o)
    cf('R2','router ospf 1;network 10.0.0.0 0.0.0.3 area 0;int g0/0;ip address 10.0.0.2 255.255.255.252;no shutdown'); cf('R1','int g0/0;ip address 10.0.0.1 255.255.255.252;no shutdown'); ok('OSPF starts once there is an address','FULL' in sh('R1','show ip ospf neighbor'))
    # sub-interfaces are separate interfaces
    E("()=>lab([['rt','R1']],[])"); ok('? in router ospf mode',E("()=>{modes[T.R1.id]={m:'#',p:0};go('R1','conf t;router ospf 1');const L=helpPool(T.R1).map(p=>p.join(' '));return L.includes('area * stub')&&!L.includes('version *')&&!L.some(x=>/^eigrp/.test(x))}"))
    ok('no page errors',not errs,errs)
session(body)
print('ospf_all bad',len(BAD),BAD)
