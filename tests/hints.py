# רמזים (73-mode-hints.js): פקודה במצב לא נכון או עם s מיותרת, ובלי רמז כשהפקודה נכונה
import re,ccna_list as CL
from ccna_no import NOT_ON,FIX
from h import session
def body(pg,errs):
    bad=pg.evaluate("""()=>{S={d:[],l:[],n:1,t:[]};S.odr={};logs={};modes={};const a=make('rt',200,200),z=make('sw',500,200),b=[];connect(a,z);
 const T=(d,pre,c,re,inv=true)=>{modes[d.id]={m:'>',p:0};if(pre)R(d,pre);const x=explain(d,c);logs[d.id]='';run(d,c);const o=logs[d.id],L=o.trim().split('\\n').pop();
  if(re?!(re.test(x)&&re.test(L)&&o.includes('% Invalid')==inv):/^(Hint|רמז): .*(do|enable|conf t|:)/.test(x)||/% Invalid/.test(o))b.push([pre,c,x,o.slice(-200)])};
 const r='en;conf t;router ospf 1',i='en;conf t;int g0/0';
 T(a,r,'show ip ospf neighbors',/end.*: do show ip ospf neighbor$/);T(a,r,'show ip ospf neighbor',/: do show ip ospf neighbor$/);T(a,r,'do show ip ospf neighbors',/: do show ip ospf neighbor$/);
 T(a,'en','show ip ospf neighbors',/: show ip ospf neighbor$/);T(a,i,'sh ip int br',/: do sh ip int br$/);T(a,'en;conf t','ping 1.1.1.1',/: do ping 1.1.1.1$/);T(a,'en;conf t','copy run start',/: do copy run start$/);
 T(a,'','conf t',/enable.*: conf t$/);T(a,'en','int g0/0',/conf t.*: int g0\\/0$/);T(a,'','hostname X',/enable.*conf t.*: hostname X$/);T(a,'en;conf t','no shutdown',/interface g0\\/0$/);T(z,'en;conf t','show vlans brief',/: do show vlan brief$/);
 T(a,'en','show ip ospf neighbor');T(a,r,'do show ip ospf neighbor');T(a,'en','sh ip int br');T(a,i,'do sh ip int br');T(a,i,'router ospf 1');T(a,'','enable');T(a,'','ping 1.1.1.1');T(a,r,'network 1.1.1.0 0.0.0.255 area 0');
 modes[a.id]={m:'>',p:0};R(a,i);logs[a.id]='';run(a,'sh ip int br');if(!logs[a.id].startsWith('Router1(config-if)# sh ip int br\\n'+' '.repeat(20)+'^\\n% Invalid'))b.push(logs[a.id]);
 T(z,'en;conf t;vlan 20;exit;int f0/2','sw access vlan20',/: sw access vlan 20$/);T(z,'en;conf t;int f0/2','switchport trunk native vlan99',/: switchport trunk native vlan 99$/);T(a,i,'ip add10.0.0.1 255.0.0.0',/: ip add 10.0.0.1 255.0.0.0$/);T(z,'en','show vlan id10',/: show vlan id 10$/);T(z,'en;conf t','int vlan20');T(z,'en;conf t','int f0/2');
 T(a,r,'network 10.0.0.0 0.0.0.3 area0',/: network 10.0.0.0 0.0.0.3 area 0$/);
 for(const [d,pre,c] of [[z,'en;conf t;vlan 20','name vlan20'],[z,'en;conf t','hostname vlan20'],[a,'en;conf t','hostname Router1'],[a,'en;conf t','ip dhcp pool vlan10'],[a,i,'description vlan20'],[a,'en;conf t','username vlan20 password access1'],[a,'en;conf t','ip access-list extended host10'],[a,'en;conf t','ip host vlan20 1.1.1.1'],[z,'en','show vlan name vlan20'],[z,'en','show int vlan1'],[a,'en','show run | inc vlan20'],[z,'en;conf t','int range f0/1-3']])T(d,pre,c);
 R(z,'en;conf t;int f0/2');for(const [c,w] of [['sw zz','zz'],['sw access vlan20','vlan20'],['sw mo zz','zz']]){logs[z.id]='';run(z,c);const o=logs[z.id].split('\\n');if(/Ambiguous/.test(logs[z.id])||!o[0].startsWith(z.name+'(config-if)# '+c)||o[1].indexOf('^')!=o[0].lastIndexOf(w))b.push(logs[z.id])}
 return b}""")
    # every valid command, in its own mode: no hint
    J="""([typ,mod,pre,cs])=>{S={d:[],l:[],n:1,t:[]};S.odr={};logs={};modes={};const a=make(typ,200,200);a.model=mod;R(a,'en'+(pre?';'+pre:''));const m=JSON.stringify(modes[a.id]);
     return cs.map(x=>{modes[a.id]=JSON.parse(m);const h=cmdHint(a,x);return h?[x,h]:null}).filter(Boolean)}"""
    n=0
    for name,devs,pre,cl,_ in CL.SECTIONS:
        for dv in devs:
            typ,mod=('rt','2911') if dv=='R' else ('sw','2960' if dv=='2' else '3650')
            ls=[FIX(dv,x.lstrip('~')) for x in cl.split('\n') if x.strip() and not NOT_ON(dv,name,x.lstrip('~'))]
            n+=len(ls)
            for c,h in pg.evaluate(J,[typ,mod,FIX(dv,pre),ls]): bad.append([mod,name,c,h])
    for x in bad: print('BAD',str(x)[:260])
    print('hints checked',n,'bad',len(bad)+len(errs),errs)
if __name__=='__main__': session(body)
