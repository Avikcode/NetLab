# סרגל הציוד: כבלים בסרגל, חלונית סוגים, גרירה, הסתרה, סרגל מוקטן, והדגמים החדשים
import os, pathlib
from playwright.sync_api import sync_playwright
HTML = pathlib.Path(os.environ.get('NETLAB_HTML', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'NetLab.html'))).resolve().as_uri()
bad, errs = [], []
def ck(n, ok, info=''):
    print('OK ' if ok else 'BAD', n, '' if ok else info)
    if not ok: bad.append(n)
with sync_playwright() as p:
    b = getattr(p, os.environ.get('NETLAB_BROWSER', 'chromium')).launch(); pg = b.new_page(viewport={'width': 1200, 'height': 760})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(HTML); J = pg.evaluate
    box = lambda s: pg.locator(s).bounding_box()
    rtl = J("getComputedStyle(document.body).direction") == 'rtl' and J("document.documentElement.lang") == 'he'
    ck('cables in the equipment bar', J("$('#cable').parentElement.id") == 'palette' and not J("!!$('header #cable')"))
    P = box('#palette'); ck('bar on the right side', (P['x'] > 1000) == rtl, P)
    vis = lambda: J("[...document.querySelectorAll('#palette [data-p]')].map(b=>b.dataset.p)")
    ck('default bar', vis() == ['pc', 'sw2960', 'rt2911', 'sv'], vis())
    for k in ('pc', 'sw2960', 'rt2911', 'sv'): pg.click(f'[data-p={k}]'); ck('one click adds ' + k, J("S.d.at(-1).t+(S.d.at(-1).model||'')") == k and not pg.locator('#palfly').is_visible())
    J("()=>{S.d=[];S.n=1;sel=new Set();draw()}")
    pg.click('#palmore'); F = box('#palfly'); ck('list opens inwards', F['x'] + F['width'] <= P['x'] if rtl else F['x'] >= P['x'] + P['width'], (F, P)); ck('all kinds', pg.locator('#palfly [data-add]:visible').count() == 12)
    pg.click('[data-kind=lap]'); pg.click('[data-kind=prn]'); pg.click('[data-add=pc]:not([data-kind])')
    ck('names and kinds', J("S.d.map(d=>d.t+d.name+(d.kind||''))") == ['pcLaptop1lap', 'pcPrinter1prn', 'pcPC1'], J("S.d.map(d=>d.name)"))
    pg.keyboard.press('Escape'); ck('Escape closes', not pg.locator('#palfly').is_visible())
    pg.click('#palmore'); pg.mouse.click(600 if rtl else 900, 700); ck('click outside closes', not pg.locator('#palfly').is_visible())
    def drag(s, x, y):
        q = box(s); pg.mouse.move(q['x'] + q['width'] / 2, q['y'] + 12); pg.mouse.down(); pg.mouse.move(x, y, steps=8); pg.mouse.up()
    pg.click('#palmore'); drag('[data-model="4331"]', 600, 300); ck('drag from the list', J("[S.d.at(-1).model,S.d.at(-1).t]") == ['4331', 'rt'] and not pg.locator('#palfly').is_visible())
    drag('[data-p=rt2911]', 600, 420); ck('drag from the bar', J("S.d.at(-1).model") == '2911')
    # cables still work from the new place
    J("()=>{S.d=[];S.l=[];const a=make('pc',300,200),z=make('sw',500,200);sel=new Set();draw()}"); pg.click('#cable'); ck('cable mode on', J("$('#cable').classList.contains('on')"))
    for i in (0, 1):
        q = pg.locator('#net g[data-id]').nth(i).bounding_box(); pg.mouse.click(q['x'] + q['width'] / 2, q['y'] + 12)
    ck('cable made', J("S.l.length") == 1); pg.keyboard.press('Escape')
    # hide, small, reload
    n = J("S.d.length"); pg.click('#paledit'); ck('editing shows all kinds', pg.locator('#palfly').is_visible()); pg.click('#palfly [data-model="3650"]'); pg.click('#palfly [data-model="4321"]'); pg.click('[data-p=sv]')
    ck('several kinds in the bar, order kept', vis() == ['pc', 'sw2960', 'sw3650', 'rt2911', 'rt4321'], vis()); pg.click('#paledit'); ck('editing adds no device, list closes', J("S.d.length") == n and not pg.locator('#palfly').is_visible())
    pg.click('[data-p=sw3650]'); ck('pinned kind adds at once', J("S.d.at(-1).model") == '3650')
    w = box('#palette')['width']; pg.click('#palsize'); ck('small bar shows the model', box('#palette')['width'] <= 52 < w and pg.locator('[data-p=sw3650] small').is_visible())
    pg.reload(); ck('kept after reopening', box('#palette')['width'] <= 52 and vis() == ['pc', 'sw2960', 'sw3650', 'rt2911', 'rt4321'], vis()); pg.click('#palsize'); ck('large again', box('#palette')['width'] == w)
    # order
    pg.click('#paledit'); n = J("S.d.length"); q = box('[data-p=pc]'); drag('[data-p=rt4321]', q['x'] + 20, q['y'] + 3)
    ck('drag to the top', vis() == ['rt4321', 'pc', 'sw2960', 'sw3650', 'rt2911'], vis())
    q = box('[data-p=rt2911]'); drag('[data-p=pc]', q['x'] + 20, q['y'] + q['height'] - 3); ck('drag to the bottom', vis() == ['rt4321', 'sw2960', 'sw3650', 'rt2911', 'pc'], vis())
    pg.focus('[data-p=pc]'); pg.keyboard.press('ArrowUp'); ck('arrow key', vis() == ['rt4321', 'sw2960', 'sw3650', 'pc', 'rt2911'], vis())
    pg.click('#palfly [data-model="3560"]'); ck('new kind next to its type', vis() == ['rt4321', 'sw2960', 'sw3650', 'sw3560', 'pc', 'rt2911'], vis())
    pg.click('[data-p=sw3560]'); ck('a click still removes', vis() == ['rt4321', 'sw2960', 'sw3650', 'pc', 'rt2911'], vis())
    if os.environ.get('SHOT'):
        q = box('[data-p=pc]'); pg.mouse.move(q['x'] + 30, q['y'] + 20); pg.mouse.down(); pg.mouse.move(q['x'] + 30, q['y'] - 40, steps=6); pg.screenshot(path=os.environ['SHOT']); pg.mouse.move(q['x'] + 30, q['y'] + 20, steps=6); pg.mouse.up()
    pg.click('#paledit'); ck('no device added', J("S.d.length") == n); pg.reload(); ck('order kept', vis() == ['rt4321', 'sw2960', 'sw3650', 'pc', 'rt2911'], vis())
    J("()=>{localStorage.removeItem('netlab-pal-order');localStorage.setItem('netlab-pal-pins','[\"pc\",\"rt2911\",\"sw3650\",\"sw2960\"]')}"); pg.reload(); ck('bar of the last version', vis() == ['pc', 'sw2960', 'sw3650', 'rt2911'], vis())
    for h, want in ((['sw3650', 'rt1941', 'rt4321'], ['pc', 'sw2960', 'rt2911', 'sv']), (['g:sv'], ['pc', 'sw2960', 'rt2911']), (['rt2911', 'rt1941'], ['pc', 'sw2960', 'sw3650', 'rt4321', 'sv'])):
        J("h=>{localStorage.removeItem('netlab-pal-pins');localStorage.removeItem('netlab-pal-order');localStorage.setItem('netlab-pal-hidden',JSON.stringify(h))}", h); pg.reload(); ck('older layout ' + h[0], vis() == want, vis())
    J("()=>{localStorage.setItem('netlab-hidden',JSON.stringify(['cable']))}"); pg.reload(); ck('cable never lost', pg.locator('#cable').is_visible())
    r = J("""()=>{S={d:[],l:[],n:1,t:[]};S.odr={};logs={};modes={};const mk=(t,m)=>{const d=make(t,300,300);d.model=m;R(d,'en');return d},R=(d,a)=>a.split(';').forEach(c=>run(d,c)),say=(d,c)=>{logs[d.id]='';run(d,c);return logs[d.id]},o=[];
      const T=(n,ok,i)=>{if(!ok)o.push([n,i])},s=mk('sw','3560'),q=mk('rt','2901'),x=mk('rt','4331'),z=mk('sw','3650');
      T('ports',ports(q)==2&&ports(x)==3&&pname(x,2)=='g0/0/2'&&pname(q,1)=='g0/1');
      R(s,'conf t;int range f0/1-2');T('auto trunk rejected',/Command rejected.*"Auto"/.test(say(s,'switchport mode trunk'))&&s.sw?.[0]?.mode!='trunk',logs[s.id]);T('short form too',/Command rejected/.test(say(s,'sw mo tr')),logs[s.id]);
      R(s,'switchport trunk encapsulation dot1q;switchport mode trunk;end');T('trunk after dot1q',s.sw[0].mode=='trunk'&&s.sw[1].mode=='trunk');const c=config(s);T('order in show run',c.indexOf('encapsulation dot1q')<c.indexOf('mode trunk')&&c.includes('encapsulation dot1q'),c.slice(0,300));
      R(s,'conf t;ip routing;int vlan 1;ip address 10.0.0.254 255.255.255.0;no shut;int f0/5;no switchport;ip address 10.5.0.1 255.255.255.0;exit;router ospf 1;network 10.0.0.0 0.255.255.255 area 0;end');T('3560 routes',s.l3&&s.ospf!=null,config(s));
      R(z,'conf t;int f0/1;switchport mode trunk;end');T('3650 needs no dot1q',z.sw[0].mode=='trunk');
      T('versions',/WS-C3560-24PS/.test(say(s,'show version'))&&/ISR4331/.test(say(x,'show version'))&&/CISCO2901/.test(say(q,'show version')));
      const r2=mk('sw','3560');cfgApply&&0;const L=c.split('\\n');R(r2,'conf t');L.forEach(l=>run(r2,l.trim()));T('config can be typed back',r2.sw?.[0]?.mode=='trunk',logs[r2.id].slice(-300));return o}""")
    ck('models', not r, r)
    b.close()
print('palette bad', len(bad), 'errors', errs, bad)
