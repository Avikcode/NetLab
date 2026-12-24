# נתב על מקל עם VLAN 1: תת-ממשק native עובד, ובלי native יש רמז
from h import session
bad=[]
def body(pg,errs):
    def ck(n,ok,i=''):
        print('OK ' if ok else 'BAD',n,'' if ok else i)
        if not ok: bad.append(n)
    B="""([rt,sw])=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const p=make('pc',1,400),q=make('pc',300,400),z=make('sw',200,200),r=make('rt',200,1);z.model='2960';r.model='2911';connect(p,z);connect(q,z);connect(z,r);
      for(const [d,i,g] of [[p,'192.16.10.1','192.16.10.254'],[q,'192.16.20.1','192.16.20.254']]){iface(d,0).ip=i;iface(d,0).mask='255.255.255.0';d.gw=g}
      R(z,'en;conf t;vlan 2;exit;int f0/2;switchport mode access;switchport access vlan 2;int f0/3;switchport mode trunk'+sw+';end');R(r,'en;conf t;int g0/0;no shutdown;'+rt+';end');
      return {a:ping(p,'192.16.20.1'),b:ping(q,'192.16.10.1'),g:ping(p,'192.16.10.254'),r:ping(r,'192.16.10.1'),h:hint(p,'192.16.20.1'),cfg:(run(r,'show run'),logs[r.id]),au:audit().join('|')}}"""
    A=';ip address 192.16.10.254 255.255.255.0;int g0/0.2;encapsulation dot1q 2;ip address 192.16.20.254 255.255.255.0'
    x=pg.evaluate(B,['int g0/0.1;encapsulation dot1q 1 native'+A,'']); ck('dot1q 1 native',x['a'] and x['b'] and x['g'] and x['r'] and 'native' not in x['au'],x)
    x=pg.evaluate(B,['int g0/0.1;encapsulation dot1q 1'+A,'']); ck('without native: no ping, with a hint',not x['a'] and 'encapsulation dot1q 1 native' in x['h'] and 'dot1q 1 native' in x['au'],[x['a'],x['h'],x['au']])
    x=pg.evaluate(B,['int g0/0.1;encapsulation dot1q 1'+A+';int g0/0.1;encapsulation dot1q 1 native','']); ck('native added later keeps the address',x['a'] and x['b'] and 'encapsulation dot1q 1 native\n ip address 192.16.10.254' in x['cfg'],x)
    x=pg.evaluate(B,['int g0/0.5;encapsulation dot1q 1 native'+A,'']); ck('another sub-interface number',x['a'] and x['b'],x)
    x=pg.evaluate(B,['int g0/0.1;encapsulation dot1q 1 native'+A+';int g0/0.1;shutdown','']); ck('shutdown sub-interface',not x['a'],x)
    x=pg.evaluate(B,['int g0/0.1;encapsulation dot1q 1'+A,';switchport trunk native vlan 99']); ck('native VLAN is 99: VLAN 1 is tagged',x['a'],x)
    x=pg.evaluate(B,['int g0/0'+A,'']); ck('address on the port itself',x['a'] and x['b'],x)
    # the number of a sub-interface and its VLAN may differ; another VLAN replaces the old one
    r=pg.evaluate("""()=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const r=make('rt',200,1),z=make('sw',200,200);r.model='2911';connect(z,r);R(z,'en;conf t;int f0/1;switchport mode trunk;end');
      R(r,'en;conf t;access-list 1 permit any;int g0/0;no shutdown;int g0/0.10;encapsulation dot1q 1;ip address 10.1.0.254 255.255.255.0;ip access-group 1 in;description LAN');const o={};
      R(r,'int g0/0.10;encapsulation dot1q 10');o.one=r.sub.length;o.ip=r.sub[0].ip;o.acg=JSON.stringify(r.acg);
      R(r,'encapsulation dot1q 7');logs[r.id]='';R(r,'end;show run;show ip int brief;show ip route;show run int g0/0.10');o.out=logs[r.id];
      logs[r.id]='';R(r,'conf t;int g0/0.7;ip address 9.9.9.9 255.0.0.0;encapsulation dot1q 7');o.dup=logs[r.id];o.same=r.sub.length+r.sub[0].ip;
      R(r,'no int g0/0.10');o.gone=r.sub.length;R(r,'int g0/0.7;encapsulation dot1q 7;ip address 9.9.9.9 255.0.0.0');o.after=r.sub.length+r.sub[0].ip;return o}""")
    ck('another VLAN replaces the old one, address and ACL stay',r['one']==1 and r['ip']=='10.1.0.254' and r['acg']=='{"0.10in":"1"}',r)
    o=r['out']; ck('shown by the number that was typed','interface g0/0.10\n encapsulation dot1q 7\n' in o and 'GigabitEthernet0/0.10  10.1.0.254' in o and 'g0/0.7' not in o and '0/0.7' not in o and o.count('ip access-group 1 in')==2 and o.count('description LAN')==2 and 'directly connected, GigabitEthernet0/0.10' in o,o)
    ck('the same VLAN twice: refused as in IOS','same VID (7) is not permitted' in r['dup'] and '0/0.10' in r['dup'] and r['same']=='110.1.0.254',r)
    ck('no interface, by the number',r['gone']==0 and r['after']=='19.9.9.9',r)
    print('native1 bad',len(bad)+len(errs),errs)
session(body)
