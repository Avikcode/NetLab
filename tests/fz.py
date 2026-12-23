import random
from h import session
cmds=['en','conf t','int g0/0','int g0/1','int f0/1','ip address 10.1.1.1 255.255.255.0','no shut','shut','exit','end','sh run','sh ip route','ping 10.0.0.2','ping 192.168.1.10','vlan 10','switchport mode access','switchport access vlan 10','ip route 1.1.1.0 255.255.255.0 10.0.0.2','router ospf 1','network 10.0.0.0 0.255.255.255 area 0','int range f0/1 - 3','?','sh ?','foo bar','ip dhcp pool X','spanning-tree vlan 1 priority 4096','ipv6 unicast-routing','access-list 1 permit any','int vlan 1','ipconfig /renew','tracert 10.0.0.2','traceroute 10.0.0.2','sh mac address-table','reload','do sh ip int br','']
def body(pg,errs):
    random.seed(7);pg.click('#demo');n=0
    for i in range(500):
        a=random.choice(['add','cmd','cmd','cmd','undo','del','tab','cab','sim','demo','box','zoom'])
        try:
            if a=='add':
                t,k=random.choice([('pc','[data-add=pc]:not([data-kind])'),('pc','[data-kind=lap]'),('pc','[data-kind=prn]'),('sv',''),('rt','[data-model="2911"]'),('rt','[data-model="4331"]'),('sw','[data-model="3560"]'),('sw','[data-model="2960"]')])
                if not k or not pg.locator(k).is_visible(): pg.click('[data-g=%s]'%t,timeout=1500)
                if k: pg.click(k,timeout=1500)
            elif a=='cmd':
                pg.evaluate('(n)=>{const d=S.d[n%S.d.length];if(d)pick([d.id])}',random.randint(0,30))
                if pg.locator('#cmd').count(): pg.fill('#cmd',random.choice(cmds),timeout=1500);pg.press('#cmd','Enter')
            elif a=='undo': pg.click('#undo',timeout=1500)
            elif a=='del': pg.evaluate('(n)=>{const d=S.d[n%S.d.length];if(d){pick([d.id]);remove()}}',random.randint(0,30))
            elif a=='tab': pg.evaluate('()=>{if(T.l.length<4){T.l.push(JSON.stringify({d:[],l:[],n:1,v2:1}));go(T.l.length-1);tabs()}else go(Math.floor(Math.random()*T.l.length))}')
            elif a=='cab': pg.evaluate('()=>{const d=S.d.filter(x=>x.t!="sw");if(d.length>1)connect(d[0],S.d.at(-1));draw()}')
            elif a=='sim': pg.evaluate('()=>{if(S.d.length>1&&ips(S.d[0])[0]){simOn=true;$("#sim").hidden=false;simBuild(S.d[0].id,"10.0.0.2");simStep()}}')
            elif a=='demo': pg.click('#demo',timeout=1500)
            elif a=='box': pg.mouse.move(300,300);pg.mouse.down();pg.mouse.move(600,450,steps=3);pg.mouse.up()
            elif a=='zoom': pg.keyboard.press(random.choice(['Control+Equal','Control+Minus','Control+Digit0']))
        except Exception as e: n+=1
    pg.wait_for_timeout(800)
    print('harness-skips',n);print('page errors:',sorted(set(errs))[:10])
session(body)
