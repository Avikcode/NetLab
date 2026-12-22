from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const p1=make('pc',100,100),p2=make('pc',500,100),s1=make('sw',250,100),s2=make('sw',400,100),p3=make('pc',100,250),p4=make('pc',500,250);
    connect(p1,s1);connect(p2,s2);connect(s1,s2);connect(p3,s1);connect(p4,s2);
    iface(p1,0).ip='10.0.0.1';iface(p2,0).ip='10.0.0.2';iface(p3,0).ip='10.0.0.3';iface(p4,0).ip='10.0.0.4';
    window.D={p1,p2,s1,s2,p3,p4};window.last=d=>logs[d.id].split('\\n').filter(Boolean).slice(-1)[0]; window.PNG=(a,b)=>{logs[D[a].id]='';R(D[a],'ping '+b);return (logs[D[a].id]||'').includes('Reply')?'OK':'FAIL'};
    window.O=(a)=>logs[D[a].id].slice(-900);draw()}""")
    def R(d,c): pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    def P(a,b): return pg.evaluate("([a,b])=>PNG(a,b)",[a,b])
    # s1: f0/1 p1, f0/2 p3? connect order: p1-s1 (s1 port 0), s1-s2 (s1 port1 / s2 port1), p3-s1(port 2); s2: p2 port0, trunk port1, p4 port2
    print('default all vlan1:',P('p1','10.0.0.2'))
    for sw,acc in (('s1',[1,3]),('s2',[1,3])): pass
    R('s1','en;conf t;int f0/1;switchport mode access;switchport access vlan 10;exit;int f0/2;switchport mode trunk;exit;int f0/3;switchport mode access;switchport access vlan 20;end')
    R('s2','en;conf t;int f0/1;switchport mode access;switchport access vlan 10;exit;int f0/2;switchport mode trunk;exit;int f0/3;switchport mode access;switchport access vlan 20;end')
    print('vlan10 over trunk:',P('p1','10.0.0.2'),'| vlan10->vlan20 isolated:',P('p1','10.0.0.4'),'| vlan20:',P('p3','10.0.0.4'))
    R('s1','conf t;int f0/2;switchport trunk allowed vlan 20;end')
    print('allowed 20 only on s1: v10',P('p1','10.0.0.2'),'(expect FAIL) v20',P('p3','10.0.0.4'),'(expect OK)')
    R('s1','conf t;int f0/2;switchport trunk allowed vlan add 10;end');print('add 10:',P('p1','10.0.0.2'))
    R('s1','conf t;int f0/2;switchport trunk allowed vlan remove 10;end');print('remove 10:',P('p1','10.0.0.2'))
    R('s1','conf t;int f0/2;switchport trunk allowed vlan all;end');print('all:',P('p1','10.0.0.2'))
    R('s1','conf t;int f0/2;switchport trunk allowed vlan except 20;end');print('except 20: v10',P('p1','10.0.0.2'),'v20',P('p3','10.0.0.4'))
    R('s1','conf t;int f0/2;no switchport trunk allowed vlan;end')
    R('s1','show interfaces trunk');print(pg.evaluate("O('s1')"))
    R('s1','show vlan brief');print(pg.evaluate("O('s1')"))
    # native vlan: put p1/p2 in vlan 99, s1 native 99 / s2 native 99 -> untagged works; mismatch -> fail
    R('s1','conf t;int f0/1;switchport access vlan 99;exit;int f0/2;switchport trunk native vlan 99;end')
    R('s2','conf t;int f0/1;switchport access vlan 99;exit;int f0/2;switchport trunk native vlan 99;end')
    print('native 99 both:',P('p1','10.0.0.2'))
    R('s2','conf t;int f0/2;switchport trunk native vlan 1;end');print('native mismatch (s1=99,s2=1):',P('p1','10.0.0.2'),'(real Cisco leaks to vlan1 - not same vlan => FAIL)')
    R('s1','show run');print(pg.evaluate("O('s1')")[-420:])
    R('s1','conf t;vlan 30;name Sales;end;show vlan brief');print(pg.evaluate("O('s1')")[-520:],errs)
session(body)
