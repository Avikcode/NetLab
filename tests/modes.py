# מצבי ה-CLI (76-cli-modes.js): נכנסים לכל מצב, ? ורשימת הפקודות, פקודה של מצב אחר נדחית עם רמז, וחלון "מצבים ופקודות"
from h import session
bad=[]
def body(pg,errs):
    def ck(n,ok,i=''):
        print('OK ' if ok else 'BAD',n,'' if ok else i)
        if not ok: bad.append(n)
    for typ,mod,least in (('rt','2911',70),('sw','2960',30),('sw','3650',48)):
        r=pg.evaluate("""([t,md])=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const d=make(t,200,200);d.model=md;const K=mHave(d),b=[];
          for(const k of K){modes={};mPath(d,k).forEach(c=>run(d,c));const got=mKey(d),pr=promptText(d);
            if(got!=k){b.push(['path',k,mPath(d,k).join('; '),got]);continue}
            if(mPrompt(k).length>1&&!pr.includes(mPrompt(k).slice(1,-2)))b.push(['prompt',k,pr]);
            if(!mRows(d,k).length||!MNAME[k])b.push(['rows',k]);
            if(k!='>'&&k!='#'&&helpPool(d).length<4)b.push(['?',k]);
            /* a command of a far mode: refused, with a hint, and the mode stays */
            for(const c of ['transport input ssh','icmp-echo 1.1.1.1','key-string abc','switchport mode access']){
              if([k,...mUp(k)].some(x=>cWhere(d,c).includes(x))||cWhere(d,c).includes('c'))continue;logs[d.id]='';run(d,c);const o=logs[d.id];
              if(!/% Invalid/.test(o)||!/(Hint|רמז): /.test(o))b.push(['nohint',k,c,o]);if(mKey(d)!=k)b.push(['moved',k,c])}
            /* a global command goes back to (config)# */
            if(!['>','#','c'].includes(k)){run(d,'hostname X');if(mKey(d)!='c'||d.name!='X')b.push(['global',k,mKey(d),d.name])}
          }return [K.length,b]}""",[typ,mod])
        ck(f'{mod}: {r[0]} modes',r[0]>=least and not r[1],r[1][:8])
    r=pg.evaluate("""()=>{S={d:[],l:[],n:1,t:[],v2:1};S.odr={};logs={};modes={};const a=make('rt',200,200);a.model='2911';const b=[];
      const T=(pre,c,ok,re)=>{modes={};R(a,'en;conf t;'+pre);logs[a.id]='';run(a,c);const o=logs[a.id];if(/% /.test(o)==ok||re&&!re.test(o))b.push([pre,c,o])};
      T('router rip','network 10.0.0.0',true);T('router rip','version 2',true);T('router rip','network 10.0.0.0 0.0.0.255 area 0',false,/router ospf 1/);T('router eigrp 1','network 10.0.0.0 0.0.0.255',true);
      T('router ospf 1','version 2',false,/router rip/);T('router ospf 1','no shutdown',true);T('int g0/0','name SALES',false);T('int g0/0','router-id 1.1.1.1',false,/router ospf 1/);T('int g0/0','int g0/1',true);
      T('ip access-list standard S','permit tcp any any eq 80',false,/\\(config-std-nacl\\)#[^]*extended/);T('ip access-list extended E','permit any',false,/\\(config-ext-nacl\\)#[^]*permit ip any any/);T('ip access-list extended E','permit ip any any',true);
      T('int g0/0.10','encapsulation dot1q 10',true,/\\(config-subif\\)#/);T('int range g0/0-1','no shutdown',true,/\\(config-if-range\\)#/);T('int g0/0','ip route 0.0.0.0 0.0.0.0 1.1.1.1',true);
      T('','router ospf',false,/Incomplete/);T('int g0/0','router ospf',false,/Incomplete/);T('int g0/0','ip address',false,/Incomplete/);
      const q=x=>{modes={};R(a,'en;conf t;'+x);return helpPool(a).map(p=>p.join(' '))};
      if(q('router rip').some(x=>/area|router-id/.test(x))||!q('router rip').some(x=>/^version/.test(x)))b.push('? rip');if(!q('router ospf 1').some(x=>/^network .* area/.test(x)))b.push('? ospf');if(q('int g0/0').some(x=>/^(hostname|router ospf)/.test(x)))b.push('? if');
      return b}""")
    ck('commands and ? by mode',not r,r[:6])
    pg.evaluate("()=>{modes={};const a=S.d[0];R(a,'en;conf t;int g0/0');pick([a.id]);draw()}"); pg.wait_for_timeout(150)
    ck('button beside the prompt',pg.locator('#modeb').is_visible()); pg.click('#modeb')
    ck('window opens on the current mode',pg.locator('#modebox nav .on').get_attribute('data-m')=='i' and pg.locator('#modebox .mr').count()>50)
    pg.click('#modebox nav [data-m="r:ospf"]'); ck('another mode','router ospf 1' in pg.locator('#modebox .mbody').inner_text())
    pg.fill('#mq','passive'); ck('search',pg.locator('#modebox .mr code').first.inner_text().startswith('passive'))
    pg.locator('#modebox .mr').first.click(); ck('click fills the command line',pg.input_value('#cmd').startswith('passive-interface') and not pg.locator('#modebox').count(),pg.input_value('#cmd'))
    pg.click('#modeb'); pg.keyboard.press('Escape'); ck('Esc closes',not pg.locator('#modebox').count())
    print('modes bad',len(bad)+len(errs),errs)
session(body)
