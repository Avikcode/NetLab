# מפת מוכנות, כרטיסיות, הדבקת show run, מצב מורה, קישור לדפדפן ומשוב.
import os, pathlib, re
from playwright.sync_api import sync_playwright
HTML = pathlib.Path(os.environ.get('NETLAB_HTML', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'NetLab.html'))).resolve().as_uri()
SHOTS = os.environ.get('SHOTS')
bad, errs = [], []
def ck(name, ok, info=''):
    print('OK ' if ok else 'BAD', name, '' if ok else info)
    if not ok: bad.append(name)
R1 = """R1#show running-config
Building configuration...

Current configuration : 1423 bytes
!
version 15.1
no service timestamps log datetime msec
!
hostname R1
!
enable secret 5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0
!
ip dhcp excluded-address 192.168.1.250 192.168.1.254
!
ip dhcp pool LAN
 network 192.168.1.0 255.255.255.0
 default-router 192.168.1.254
!
spanning-tree mode pvst
!
interface GigabitEthernet0/0
 ip address 192.168.1.254 255.255.255.0
 ip access-group 10 in
 duplex auto
 speed auto
!
interface GigabitEthernet0/1
 ip address 10.0.0.1 255.255.255.252
 duplex auto
 speed auto
!
interface GigabitEthernet0/2
 no ip address
 shutdown
!
interface Serial0/0/0
 ip address 10.9.9.1 255.255.255.252
 clock rate 2000000
!
interface Vlan1
 no ip address
 shutdown
!
router ospf 1
 log-adjacency-changes
 network 192.168.1.0 0.0.0.255 area 0
 network 10.0.0.0 0.0.0.3 area 0
!
ip classless
!
access-list 10 permit 192.168.1.0 0.0.0.255
!
banner motd ^C
Authorized only
^C
!
line con 0
!
line aux 0
!
line vty 0 4
 login
!
end
"""
R2 = """hostname R2
!
interface GigabitEthernet0/0/0
 ip address 10.0.0.2 255.255.255.252
!
interface GigabitEthernet0/0/1
 ip address 192.168.2.254 255.255.255.0
!
router ospf 1
 network 10.0.0.0 0.0.0.3 area 0
 network 192.168.2.0 0.0.0.255 area 0
!
end
"""
SW = """hostname SW1
!
vlan 10
 name SALES
!
interface FastEthernet0/1
 switchport access vlan 10
 switchport mode access
!
interface FastEthernet0/2
!
interface GigabitEthernet0/1
 switchport mode trunk
!
interface Vlan1
 ip address 192.168.1.2 255.255.255.0
!
ip default-gateway 192.168.1.254
!
end
"""
with sync_playwright() as p:
    b = getattr(p, os.environ.get('NETLAB_BROWSER', 'chromium')).launch()
    pg = b.new_page(viewport={'width': 1280, 'height': 800})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(HTML)
    en = pg.evaluate('LANG') == 'en'
    shot = lambda n: SHOTS and pg.screenshot(path=f"{SHOTS}/{'en' if en else 'he'}-{n}.png")
    def clean(name, sel):
        if en: ck(name + ' no Hebrew', not re.search('[\u0590-\u05ff]', pg.inner_text(sel).replace('שפה', '')), pg.inner_text(sel)[:200])
    J = pg.evaluate
    J("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__clip=t}}})")
    shot('top')
    # --- readiness
    ck('lesson ids unique', J("new Set(LESSONS.map(l=>l.id)).size==LESSONS.length"))
    ck('every domain has lessons and questions', J("domStats().every(r=>r.ls.length)&&DOMS.every(D=>examBank().filter(q=>domQ(q)==D.id).length>=5)"), J("JSON.stringify(DOMS.map(D=>examBank().filter(q=>domQ(q)==D.id).length))"))
    ck('weights are 100', J("DOMS.reduce((s,D)=>s+D.w,0)") == 100)
    J("learnOpen('ready')"); clean('readiness', '#learnbox'); shot('ready')
    ck('starts at 0%', pg.inner_text('#learnbox [data-p=ready] .exres b') == '0%')
    pg.click('#learnbox [data-dom="6"] [data-go=q]'); ck('domain exam opens', pg.locator('.exq').count() == 1 and J("EXAM.q.every(x=>domQ(x.q)==6)"))
    J("EXAM.q.forEach(it=>{it.ans=[].concat(it.q[2])});examEnd()")
    pg.click('#learnbox .ltabs [data-t=ready]')
    ck('exam moves its domain only', J("domStats().map(r=>r.pct>0).join()") == 'false,false,false,false,false,true', J("domStats().map(r=>r.pct).join()"))
    J("LESSONS.forEach(l=>markDone('ls-'+l.id));EXS.forEach(e=>markDone('ex-'+e.id));FAULTS1().forEach(f=>markDone('tr-'+f.k));localStorage.setItem('netlab-dom',JSON.stringify({1:'1'.repeat(30),2:'1'.repeat(30),3:'1'.repeat(30),4:'1'.repeat(30),5:'1'.repeat(30),6:'1'.repeat(30)}))")
    pg.click('#learnbox .ltabs [data-t=ready]'); ck('everything done = 100%', pg.inner_text('#learnbox [data-p=ready] .exres b') == '100%')
    J("localStorage.removeItem('netlab-dom');localStorage.removeItem('netlab-done')")
    pg.click('#learnbox .ltabs [data-t=ready]'); pg.locator('#learnbox [data-dom="1"] [data-go=ls]').click(); ck('goes to a lesson', pg.locator('#learnbox [data-p=ls] .lsh').is_visible())
    # --- flashcards
    ck('card ids unique', J("(()=>{const a=CARD_DECKS.flatMap(cardsOf).map(c=>c.id);return new Set(a).size==a.length&&a.length})()"))
    pg.click('#learnbox .ltabs [data-t=cards]'); clean('cards', '#learnbox'); shot('cards')
    pg.click('[data-deck=port]'); shot('card')
    n = int(re.search(r'\d+', pg.inner_text('#learnbox [data-p=cards] .exbar span')).group())
    ck('12 new cards', n == 12, n)
    q0 = pg.inner_text('.cdq'); pg.keyboard.press(' '); ck('space shows the answer', pg.locator('.cda').is_visible()); clean('card', '#learnbox [data-p=cards]')
    pg.keyboard.press('1'); seen = []
    for _ in range(3): seen.append(pg.inner_text('.cdq')); pg.keyboard.press(' '); pg.keyboard.press('2')
    ck('missed card returns after 3', pg.inner_text('.cdq') == q0 and q0 not in seen)
    for _ in range(30):
        if not pg.locator('.cdf').count(): break
        pg.keyboard.press(' '); pg.keyboard.press('2')
    ck('round ends', pg.locator('.cdf').count() == 0 and '11' in pg.inner_text('#learnbox [data-p=cards] .exres'))
    ck('schedule', J("(()=>{const o=Object.values(cardGet()),t=cardDay();return o.length==12&&o.filter(x=>x[0]==1&&x[1]==t+1).length==11&&o.filter(x=>x[0]==0&&x[1]==t).length==1})()"))
    ck('next round: missed + the 6 new ones', J("cardRound(cardsOf(CARD_DECKS[0])).length") == 7)
    pg.click('#lclose')
    # --- paste show run: three devices, new lab
    pg.click('#imp'); pg.click('#opcfg'); pg.fill('#cptx', R1 + R2 + SW); clean('paste', '#sharebox'); shot('paste')
    ck('three devices found', pg.locator('.cprow').count() == 3 and J("[...document.querySelectorAll('.cprow b')].map(x=>x.textContent).join()") == 'R1,R2,SW1')
    pg.click('#cpgo'); rep = pg.inner_text('#cplist'); clean('paste report', '#sharebox'); shot('pasted')
    ck('kinds', J("S.d.map(d=>d.name+d.t+d.model).join()") == 'R1rt2911,R2rt4321,SW1sw2960', J("S.d.map(d=>d.name+d.t+d.model).join()"))
    ck('cable by network', J("S.l.length==1&&pname(S.d[0],S.l[0].ap)+pname(S.d[1],S.l[0].bp)") == 'g0/1g0/0/0', J("JSON.stringify(S.l)"))
    ck('interfaces are on', J("ping(byName('R1'),'10.0.0.2')"))
    ck('OSPF works', J("ospfNbrRows(byName('R1')).length") == 1)
    ck('g0/2 stays off', J("!!byName('R1').down?.[2]"))
    cfg = J("cfgOf('R1')")
    ck('config R1', all(x in cfg for x in ('access-list 10 permit 192.168.1.0 0.0.0.255', 'ip access-group 10 in', 'default-router 192.168.1.254', 'banner motd', 'Authorized only', 'network 10.0.0.0 0.0.0.3 area 0')), cfg)
    ck('hashed password reported', '$1$' not in cfg and 'enable secret' in rep and not J("byName('R1').secret"))
    ck('serial reported', 'Serial0/0/0' in J("document.querySelector('#cplist').textContent"))
    sw = J("cfgOf('SW1')")
    ck('switch', J("swp('SW1',0).vlan==10&&byName('SW1').vlans[10]=='SALES'&&swp('SW1',23).mode=='trunk'") and '192.168.1.2' in sw, sw)
    pg.click('#cpgo')
    pg.keyboard.press('Control+z'); ck('one undo', J("S.d.length") == 0, J("S.d.length"))
    # flat text without indentation, abbreviated commands with prompts, into an existing device
    J("(()=>{const r=lnew('rt','RX',500,300),s=lnew('sw','SX',300,300);connect(s,r);save();draw()})()")
    J("cfgPasteBox(byName('RX'))"); pg.fill('#cptx', "Router(config)#int g0/0\nRouter(config-if)#ip add 192.168.5.254 255.255.255.0\nRouter(config-if)#exit\nRouter(config)#ip route 0.0.0.0 0.0.0.0 192.168.5.1"); pg.click('#cpgo')
    ck('typed commands', J("byName('RX').if[0].ip=='192.168.5.254'&&byName('RX').routes.length==1"), pg.inner_text('#cplist')); pg.click('#cpgo')
    J("cfgPasteBox(byName('RX'))"); pg.fill('#cptx', "interface GigabitEthernet0/1\nip address 172.16.0.1 255.255.0.0\nrouter ospf 1\nnetwork 172.16.0.0 0.0.255.255 area 0\nip route 10.0.0.0 255.0.0.0 192.168.5.2"); pg.click('#cpgo')
    ck('flat text', J("byName('RX').if[1]?.ip=='172.16.0.1'&&byName('RX').onets?.length==1&&byName('RX').routes.length==2"), pg.inner_text('#cplist')); pg.click('#cpgo')
    # NetLab's own config survives a round trip
    J("taskOpen('ex','capstone')")
    J("""()=>{const e=EXS.find(x=>x.id=='capstone');for(const k in e.sol){const d=byName(k.split(' ')[0]);if(d.t!='pc')e.sol[k].forEach(c=>run(d,c.split('   ')[0]))}window.C0=['SW1','R1','R2'].map(cfgOf)}""")
    C0 = J("C0"); J("cfgPasteBox()"); pg.fill('#cptx', '\n'.join(C0)); J("document.querySelectorAll('#cplist select').forEach(s=>s.value='')"); pg.click('#cpgo')
    C1 = J("S.d.slice(-3).map(d=>config(d))"); norm = lambda c: sorted(l.strip() for l in c.split('\n') if l.strip())
    for i, nme in enumerate(['SW1', 'R1', 'R2']): ck('round trip ' + nme, norm(C0[i]) == norm(C1[i]), str(set(norm(C0[i])) ^ set(norm(C1[i]))))
    pg.click('#cpgo')
    # --- teacher
    J("taskOpen('ex','static')")
    J("learnOpen('teach')"); clean('teacher empty', '#learnbox [data-p=teach]')
    J("""()=>{const e=EXS.find(x=>x.id=='static');for(const k in e.sol){const d=byName(k.split(' ')[0]);if(d&&d.t!='pc')e.sol[k].forEach(c=>run(d,c.split('   ')[0]))}}""")
    pg.click('#tcsug'); n = pg.locator('.tcr').count(); ck('suggested tasks all pass', n >= 5 and pg.locator('.tcr .bad').count() == 0, n)
    def add(k, *v):
        pg.select_option('#tck', k)
        for i, x in enumerate(v):
            el = pg.locator(f'[data-f="{i}"]')
            (el.select_option(label=x) if el.evaluate('e=>e.tagName') == 'SELECT' else el.fill(x))
        pg.click('#tcadd')
    add('route', 'R1', '192.168.2.0/24'); ck('route task passes', pg.locator('.tcr').count() == n + 1 and pg.locator('.tcr .bad').count() == 0)
    add('cfg', 'R1', 'ip route 192.168.2.0'); ck('config task passes', pg.locator('.tcr').count() == n + 2 and pg.locator('.tcr .bad').count() == 0)
    add('ip', 'R1', '999.1.1.1'); ck('bad value refused', pg.locator('.tcr').count() == n + 2 and pg.inner_text('#tcm') != '')
    add('noping', 'PC1', 'PC2'); ck('false task is ✗', pg.locator('.tcr .bad').count() == 1); pg.locator('.tcr [data-x]').last.click()
    pg.fill('#tct', 'Static <b>lab</b>'); pg.fill('#tci', 'Connect both networks'); pg.locator('[data-h]').first.fill('look at R1')
    clean('teacher', '#learnbox [data-p=teach]'); shot('teach')
    pg.click('#tclink'); pg.wait_for_timeout(300); link = J('window.__clip'); ck('student link', link.startswith('https://avikcode.github.io/NetLab/#n='), link[:80])
    J("document.querySelector('#learnbox')?.remove()")
    # the student opens the link in the address bar of a fresh browser
    st = b.new_context(viewport={'width': 1280, 'height': 800}).new_page(); st.on('pageerror', lambda e: errs.append(str(e)))
    st.goto(HTML + '#' + link.split('#')[1]); st.wait_for_selector('#opgo:not([disabled])'); info = st.inner_text('#opinfo'); ck('tasks announced', str(n + 2) in info, info)
    st.click('#opgo'); st.wait_for_selector('#task'); ck('student sees the tasks', st.locator('#task li').count() == n + 2 and 'Static <b>lab</b>' in st.inner_text('#task'))
    ck('settings removed, PCs kept', st.evaluate("!byName('R1').if.length&&!byName('R1').routes.length&&byName('PC1').if[0].ip!=''"))
    st.click('#tchk'); ck('fails before', st.locator('#task li.ok').count() == 0 and st.locator('#task .tscore.bad').count() == 1, st.inner_text('#task'))
    st.evaluate("twoIfs(byName('R1'),byName('R2'))")
    st.evaluate("""()=>{const e=EXS.find(x=>x.id=='static');for(const k in e.sol){const d=byName(k.split(' ')[0]);if(d&&d.t!='pc')e.sol[k].forEach(c=>run(d,c.split('   ')[0]))}}""")
    st.click('#tchk'); ck('passes after', st.locator('#task li.ok').count() == n + 2 and '100%' in st.inner_text('#task'), st.inner_text('#task'))
    if SHOTS: st.screenshot(path=f"{SHOTS}/{'en' if en else 'he'}-student.png")
    st.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__clip=t}}})"); st.click('#tres'); st.wait_for_timeout(100)
    ck('result text', f'{n+2}/{n+2} (100%)' in st.evaluate('__clip'), st.evaluate('__clip'))
    st.reload(); ck('tasks stay after reload', st.locator('#task li').count() == n + 2)
    st.click('#tx'); ck('close asks first', st.locator('#task').count() == 1); st.click('#tx'); ck('then closes', st.locator('#task').count() == 0)
    ck('hostile link is cleaned', st.evaluate("teachClean({kind:'t',steps:[{k:'constructor',a:'x'},{k:'__proto__'},{k:'ping',a:{},b:null}]}).steps.length") == 1)
    # --- share + feedback
    pg.click('#share'); [pg.wait_for_timeout(50) for _ in range(60) if not pg.evaluate("document.querySelector('#shlink').value.startsWith('https')")]; clean('share', '#sharebox'); shot('share')
    pg.click('#shcopyapp'); pg.wait_for_timeout(100); ck('app link', J('__clip').startswith('netlab://lab?')); pg.click('#shcopy'); pg.wait_for_timeout(100); ck('web link', J('__clip').startswith('https://avikcode.github.io/NetLab/#'))
    ck('web link reads back', J("linkRead(__clip).then(r=>labValid(r.o)&&r.o.d.length==S.d.length)")); pg.click('.shx')
    J("window.__open=[];window.open=u=>{__open.push(u)}"); pg.click('#feedback'); clean('feedback', '#sharebox'); shot('feedback'); pg.click('#fbbug')
    u = [x for x in J('__open') if x][0]; ck('issue link', u.startswith('https://github.com/Avikcode/NetLab/issues/new?labels=bug&title='), u)
    b.close()
print('bad', len(bad), bad, 'errors', errs)
