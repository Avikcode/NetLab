/* Learning: exercises with an automatic check, troubleshooting (a hidden fault), subnetting
   calculator + quiz, and a one-line Hebrew explanation of the command being typed.
   An exercise opens in its own lab tab; its state lives in S.task, so it is saved with the tab. */

/* ---------- small helpers ---------- */
/* Hebrew text with commands inside: each English/command run gets its own left-to-right box */
// באנגלית כל הטקסט באותיות לטיניות: מציגים כטקסט רגיל, והחץ ← ("ואז" בעברית) הופך ל-→
const fmt = (s, plain) => LANG == 'en' ? esc(s).replace(/←/g, '→') : esc(s).replace(/\/?[A-Za-z0-9][A-Za-z0-9 .\/:#*_-]*[A-Za-z0-9#*]|[A-Za-z]/g, m => /^\d+$/.test(m) ? m : plain ? `<bdi dir="ltr">${m}</bdi>` : `<code dir="ltr">${m}</code>`);
const pmask = n => { const m = n ? (0xffffffff << (32 - n)) >>> 0 : 0; return [24, 16, 8, 0].map(s => m >>> s & 255).join('.') };
const ipStr = v => [24, 16, 8, 0].map(s => (v >>> 0) >>> s & 255).join('.');
const byName = n => S.d.find(d => d.name == n);
const cfgRun = (d, cmds) => { cmds.split(';').forEach(c => run(d, c.trim())); logs[d.id] = ''; delete modes[d.id] };
function hostSet(d, ip, mask, gw) { const f = iface(d, 0); f.ip = ip; f.mask = mask; d.gw = gw || '' }
function lnew(t, name, x, y) { const d = make(t, x, y); d.name = name; return d }
const pingOk = (a, b) => { const A = byName(a), ip = /^\d/.test(b) ? b : byName(b)?.if?.[0]?.ip; return !!(A && ip && ping(A, ip)) };
const ifUp = (r, p, ip) => r && r.if[p]?.ip == ip && !r.down?.[p];
const hasRoute = (r, net) => (r?.routes || []).some(x => x.net == net);
const swp = (n, p) => byName(n)?.sw?.[p] || {};

/* common topologies */
function topoLan() {
  const p1 = lnew('pc', 'PC1', 140, 300), p2 = lnew('pc', 'PC2', 140, 460), s = lnew('sw', 'SW1', 360, 380), r = lnew('rt', 'R1', 580, 380);
  connect(p1, s); connect(p2, s); connect(s, r);
  return { p1, p2, s, r }
}
function topoTwo() {
  const p1 = lnew('pc', 'PC1', 90, 380), s1 = lnew('sw', 'SW1', 260, 380), r1 = lnew('rt', 'R1', 440, 380), r2 = lnew('rt', 'R2', 640, 380), s2 = lnew('sw', 'SW2', 820, 380), p2 = lnew('pc', 'PC2', 990, 380);
  [[p1, s1], [s1, r1], [r1, r2], [r2, s2], [s2, p2]].forEach(([a, b]) => connect(a, b));
  return { p1, s1, r1, r2, s2, p2 }
}
const twoIfs = (r1, r2) => { cfgRun(r1, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;int g0/1;ip address 10.0.0.1 255.255.255.252;no shut;end'); cfgRun(r2, 'en;conf t;int g0/0;ip address 10.0.0.2 255.255.255.252;no shut;int g0/1;ip address 192.168.2.254 255.255.255.0;no shut;end') };
const twoHosts = (p1, p2) => { hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254'); hostSet(p2, '192.168.2.10', '255.255.255.0', '192.168.2.254') };

/* ---------- exercises ---------- */
const EXS = [{
  id: 'basic', lvl: 'מתחילים', title: 'הגדרה בסיסית של נתב',
  intro: 'נתב חדש מהקופסה. תנו לו שם, סיסמה ותחברו אליו מחשב.',
  build() { const { p1, p2, r } = topoLan(); hostSet(p2, '192.168.1.11', '255.255.255.0', '192.168.1.254') },
  steps: [
    ['שם הנתב R1-HQ', () => byName('R1-HQ')?.t == 'rt', 'במצב config: hostname R1-HQ'],
    ['סיסמה מוצפנת למצב enable: cisco', () => S.d.find(d => d.t == 'rt')?.secret == 'cisco', 'enable secret cisco'],
    ['g0/0 עם כתובת 192.168.1.254/24 ופעיל', () => ifUp(S.d.find(d => d.t == 'rt'), 0, '192.168.1.254'), 'interface g0/0 ← ip address 192.168.1.254 255.255.255.0 ← no shutdown'],
    ['PC1: כתובת 192.168.1.10, מסכה /24, שער 192.168.1.254', () => { const d = byName('PC1'); return d.if[0]?.ip == '192.168.1.10' && d.if[0].mask == '255.255.255.0' && d.gw == '192.168.1.254' }, 'לחצו על PC1 ומלאו את השדות בצד'],
    ['PC1 מצליח לעשות ping לנתב', () => pingOk('PC1', '192.168.1.254'), 'אם נכשל: בדקו שה-g0/0 ב-no shutdown ושהכתובות באותה רשת'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'hostname R1-HQ', 'enable secret cisco', 'interface g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shutdown', 'end'], PC1: ['IP 192.168.1.10 · מסכה 255.255.255.0 · שער 192.168.1.254'] }
}, {
  id: 'two', lvl: 'מתחילים', title: 'שתי רשתות ונתב אחד',
  intro: 'שני מחשבים בשתי רשתות שונות. הנתב יחבר ביניהן.',
  build() {
    const p1 = lnew('pc', 'PC1', 140, 380), s1 = lnew('sw', 'SW1', 330, 380), r = lnew('rt', 'R1', 540, 380), s2 = lnew('sw', 'SW2', 750, 380), p2 = lnew('pc', 'PC2', 940, 380);
    [[p1, s1], [s1, r], [r, s2], [s2, p2]].forEach(([a, b]) => connect(a, b)); twoHosts(p1, p2)
  },
  steps: [
    ['g0/0 = 192.168.1.254/24 ופעיל', () => ifUp(byName('R1'), 0, '192.168.1.254'), 'interface g0/0 ← ip address 192.168.1.254 255.255.255.0 ← no shutdown'],
    ['g0/1 = 192.168.2.254/24 ופעיל', () => ifUp(byName('R1'), 1, '192.168.2.254'), 'interface g0/1 ← ip address 192.168.2.254 255.255.255.0 ← no shutdown'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), 'בדקו ב-PC1 וב-PC2 שהשער הוא כתובת הנתב ברשת שלהם. אפשר להריץ סימולציה ולראות איפה החבילה נעצרת'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'interface g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shutdown', 'interface g0/1', 'ip address 192.168.2.254 255.255.255.0', 'no shutdown', 'end'] }
}, {
  id: 'vlan', lvl: 'בינוני', title: 'VLANים בסוויץ\'',
  intro: 'שלושה מחשבים על סוויץ\' אחד. PC1 ו-PC2 במחלקת מכירות, PC3 בהנהלה. הם לא אמורים לראות אחד את השני.',
  build() {
    const s = lnew('sw', 'SW1', 500, 260), a = lnew('pc', 'PC1', 260, 440), b = lnew('pc', 'PC2', 500, 460), c = lnew('pc', 'PC3', 740, 440);
    connect(s, a); connect(s, b); connect(s, c);
    hostSet(a, '192.168.10.11', '255.255.255.0'); hostSet(b, '192.168.10.12', '255.255.255.0'); hostSet(c, '192.168.10.13', '255.255.255.0')
  },
  steps: [
    ['VLAN 10 בשם SALES ו-VLAN 20 בשם MGMT', () => { const v = byName('SW1').vlans || {}; return /^sales$/i.test(v[10] || '') && /^mgmt$/i.test(v[20] || '') }, 'vlan 10 ← name SALES, ואז vlan 20 ← name MGMT'],
    ['f0/1 ו-f0/2 ב-VLAN 10 (access)', () => swp('SW1', 0).vlan == 10 && swp('SW1', 1).vlan == 10, 'interface range f0/1 - 2 ← switchport mode access ← switchport access vlan 10'],
    ['f0/3 ב-VLAN 20 (access)', () => swp('SW1', 2).vlan == 20, 'interface f0/3 ← switchport mode access ← switchport access vlan 20'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), 'שניהם צריכים להיות באותו VLAN'],
    ['PC1 לא מצליח לעשות ping ל-PC3', () => !pingOk('PC1', 'PC3'), 'אם עדיין יש ping: PC3 עדיין ב-VLAN של PC1'],
  ],
  sol: { SW1: ['enable', 'configure terminal', 'vlan 10', 'name SALES', 'vlan 20', 'name MGMT', 'exit', 'interface range f0/1 - 2', 'switchport mode access', 'switchport access vlan 10', 'interface f0/3', 'switchport mode access', 'switchport access vlan 20', 'end'] }
}, {
  id: 'roas', lvl: 'בינוני', title: 'Router-on-a-stick',
  intro: 'ה-VLANים כבר מוגדרים בסוויץ\'. עכשיו צריך שהנתב ינתב ביניהם דרך כבל אחד (trunk).',
  build() {
    const r = lnew('rt', 'R1', 500, 160), s = lnew('sw', 'SW1', 500, 320), a = lnew('pc', 'PC1', 300, 480), b = lnew('pc', 'PC2', 700, 480);
    connect(s, a); connect(s, b); connect(s, r);
    cfgRun(s, 'en;conf t;vlan 10;vlan 20;int f0/1;switchport mode access;switchport access vlan 10;int f0/2;switchport mode access;switchport access vlan 20;end');
    hostSet(a, '192.168.10.10', '255.255.255.0', '192.168.10.254'); hostSet(b, '192.168.20.10', '255.255.255.0', '192.168.20.254')
  },
  steps: [
    ['f0/3 בסוויץ\' במצב trunk', () => swp('SW1', 2).mode == 'trunk', 'interface f0/3 ← switchport mode trunk'],
    ['תת-ממשק g0/0.10: dot1Q 10, כתובת 192.168.10.254', () => (byName('R1').sub || []).some(x => x.v == 10 && x.ip == '192.168.10.254'), 'interface g0/0 ← no shutdown, ואז interface g0/0.10 ← encapsulation dot1Q 10 ← ip address 192.168.10.254 255.255.255.0'],
    ['תת-ממשק g0/0.20: dot1Q 20, כתובת 192.168.20.254', () => (byName('R1').sub || []).some(x => x.v == 20 && x.ip == '192.168.20.254'), 'interface g0/0.20 ← encapsulation dot1Q 20 ← ip address 192.168.20.254 255.255.255.0'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), 'הריצו סימולציה: אפשר לראות את התג 802.1Q על כבל ה-trunk'],
  ],
  sol: { SW1: ['enable', 'configure terminal', 'interface f0/3', 'switchport mode trunk', 'end'], R1: ['enable', 'configure terminal', 'interface g0/0', 'no shutdown', 'interface g0/0.10', 'encapsulation dot1Q 10', 'ip address 192.168.10.254 255.255.255.0', 'interface g0/0.20', 'encapsulation dot1Q 20', 'ip address 192.168.20.254 255.255.255.0', 'end'] }
}, {
  id: 'static', lvl: 'בינוני', title: 'ניתוב סטטי',
  intro: 'שני נתבים, שלוש רשתות. הממשקים כבר מוגדרים, אבל כל נתב מכיר רק את הרשתות שמחוברות אליו.',
  build() { const t = topoTwo(); twoIfs(t.r1, t.r2); twoHosts(t.p1, t.p2) },
  steps: [
    ['ב-R1: נתיב לרשת 192.168.2.0/24', () => hasRoute(byName('R1'), '192.168.2.0'), 'ip route 192.168.2.0 255.255.255.0 10.0.0.2'],
    ['ב-R2: נתיב לרשת 192.168.1.0/24', () => hasRoute(byName('R2'), '192.168.1.0'), 'ip route 192.168.1.0 255.255.255.0 10.0.0.1'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), 'זכרו: ping צריך לעבוד בשני הכיוונים, אז שני הנתבים צריכים נתיב'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'ip route 192.168.2.0 255.255.255.0 10.0.0.2', 'end'], R2: ['enable', 'configure terminal', 'ip route 192.168.1.0 255.255.255.0 10.0.0.1', 'end'] }
}, {
  id: 'ospf', lvl: 'בינוני', title: 'OSPF בין שני נתבים',
  intro: 'אותה רשת כמו בניתוב הסטטי, אבל הפעם הנתבים ילמדו את הרשתות לבד עם OSPF (area 0).',
  build() { const t = topoTwo(); twoIfs(t.r1, t.r2); twoHosts(t.p1, t.p2) },
  steps: [
    ['OSPF פעיל ב-R1 עם שתי הרשתות שלו', () => byName('R1').ospf && (byName('R1').onets || []).length >= 2, 'router ospf 1 ← network 192.168.1.0 0.0.0.255 area 0 ← network 10.0.0.0 0.0.0.3 area 0'],
    ['OSPF פעיל ב-R2 עם שתי הרשתות שלו', () => byName('R2').ospf && (byName('R2').onets || []).length >= 2, 'router ospf 1 ← network 10.0.0.0 0.0.0.3 area 0 ← network 192.168.2.0 0.0.0.255 area 0'],
    ['R1 למד את 192.168.2.0 דרך OSPF', () => ribOf(byName('R1')).some(e => e.net == '192.168.2.0' && /^O/.test(e.proto)), 'בדקו show ip ospf neighbor ב-R1: צריך לראות את R2 במצב FULL'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), 'show ip route בשני הנתבים: מחפשים שורות שמתחילות ב-O'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'router ospf 1', 'network 192.168.1.0 0.0.0.255 area 0', 'network 10.0.0.0 0.0.0.3 area 0', 'end'], R2: ['enable', 'configure terminal', 'router ospf 1', 'network 10.0.0.0 0.0.0.3 area 0', 'network 192.168.2.0 0.0.0.255 area 0', 'end'] }
}, {
  id: 'dhcp', lvl: 'בינוני', title: 'שרת DHCP בנתב',
  intro: 'המחשבים מוגדרים לקבל כתובת אוטומטית (DHCP). הנתב יהיה שרת ה-DHCP.',
  build() {
    const { p1, p2, r } = topoLan(); cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;end');
    [p1, p2].forEach(p => { p.dhcpOn = true; const f = iface(p, 0); f.ip = ''; f.mask = ''; p.gw = '' })
  },
  steps: [
    ['הכתובות 192.168.1.250 עד 192.168.1.254 לא יחולקו', () => (byName('R1').excl || []).some(e => e.a == '192.168.1.250' && e.b == '192.168.1.254'), 'ip dhcp excluded-address 192.168.1.250 192.168.1.254'],
    ['pool עם הרשת 192.168.1.0/24, שער 192.168.1.254 ו-DNS 8.8.8.8', () => (byName('R1').pools || []).some(p => p.net == '192.168.1.0' && p.mask == '255.255.255.0' && p.gw == '192.168.1.254' && p.dns == '8.8.8.8'), 'ip dhcp pool LAN ← network 192.168.1.0 255.255.255.0 ← default-router 192.168.1.254 ← dns-server 8.8.8.8'],
    ['PC1 ו-PC2 קיבלו כתובת מה-pool', () => ['PC1', 'PC2'].every(n => { const d = byName(n); if (!/^192\.168\.1\./.test(d.if[0]?.ip || '')) dhcpRetry(d); const ip = d.if[0]?.ip || ''; return /^192\.168\.1\.(\d+)$/.test(ip) && +ip.split('.')[3] < 250 }), 'לחצו על מחשב ואז "חידוש", או בשורת הפקודה: ipconfig /renew'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), ''],
  ],
  sol: { R1: ['enable', 'configure terminal', 'ip dhcp excluded-address 192.168.1.250 192.168.1.254', 'ip dhcp pool LAN', 'network 192.168.1.0 255.255.255.0', 'default-router 192.168.1.254', 'dns-server 8.8.8.8', 'end'], PC1: ['ipconfig /renew'] }
}, {
  id: 'ssh', lvl: 'מתקדם', title: 'אבטחה ו-SSH',
  intro: 'מאבטחים את הנתב: סיסמאות מוצפנות, באנר, וגישה מרחוק רק ב-SSH עם משתמש.',
  build() { const { p1, r } = topoLan(); cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;end'); hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254') },
  steps: [
    ['שם הנתב R1 ושם דומיין netlab.local', () => byName('R1')?.domain == 'netlab.local', 'ip domain-name netlab.local'],
    ['משתמש admin עם secret', () => byName('R1')?.user?.name == 'admin', 'username admin secret cisco123'],
    ['מפתח RSA נוצר', () => !!byName('R1')?.rsa, 'crypto key generate rsa ← 1024'],
    ['קווי vty: login local ו-transport input ssh', () => Object.entries(byName('R1')?.lines || {}).some(([k, l]) => /^vty/.test(k) && l.login == 'local' && l.transport == 'ssh'), 'line vty 0 4 ← login local ← transport input ssh'],
    ['PC1 מתחבר בהצלחה: ssh -l admin 192.168.1.254', () => !!S.task?.ssh || modes[byName('PC1').id]?.rem?.kind == 'ssh', 'בשורת הפקודה של PC1: ssh -l admin 192.168.1.254 ואז הסיסמה של המשתמש'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'ip domain-name netlab.local', 'username admin secret cisco123', 'crypto key generate rsa', '1024', 'line vty 0 4', 'login local', 'transport input ssh', 'end'], PC1: ['ssh -l admin 192.168.1.254', 'cisco123   (הסיסמה)'] }
}];

/* ---------- troubleshooting: one working network, one hidden fault ---------- */
const FAULTS = [
  { k: 'shut', apply: t => cfgRun(t.r1, 'en;conf t;int g0/0;shutdown;end'), h: ['הבעיה בצד של PC1, בין המחשב לנתב הראשון.', 'בדקו ב-R1: show ip interface brief. אחד הממשקים לא up.'], fix: 'ב-R1 הממשק g0/0 היה כבוי (administratively down). התיקון: interface g0/0 ← no shutdown' },
  { k: 'gw', apply: t => { t.p1.gw = '192.168.1.1' }, h: ['הנתבים בסדר. הבעיה באחד המחשבים.', 'בדקו את שער ברירת המחדל של PC1 (ipconfig).'], fix: 'ל-PC1 היה שער ברירת מחדל שגוי (192.168.1.1). צריך להיות 192.168.1.254, הכתובת של הנתב.' },
  { k: 'mask', apply: t => { iface(t.p2, 0).mask = '255.255.255.252' }, h: ['הבעיה בצד של PC2.', 'השוו את המסכה של PC2 למסכה של הנתב ברשת שלו.'], fix: 'ל-PC2 הייתה מסכה /30 (255.255.255.252), אז השער שלו לא נמצא באותה רשת. צריך 255.255.255.0.' },
  { k: 'route', apply: t => { t.r2.routes = [] }, h: ['החבילה מגיעה ל-PC2, אבל התשובה לא חוזרת.', 'בדקו את טבלת הניתוב של R2: show ip route. חסרה רשת.'], fix: 'ל-R2 לא היה נתיב חזרה לרשת 192.168.1.0/24. התיקון: ip route 192.168.1.0 255.255.255.0 10.0.0.1' },
  { k: 'nh', apply: t => { t.r1.routes = [{ net: '192.168.2.0', mask: '255.255.255.0', nh: '10.0.0.3', exit: null }] }, h: ['R1 יודע על הרשת של PC2, אבל משהו בנתיב לא נכון.', 'בדקו את ה-next hop בנתיב הסטטי של R1 (show ip route / show run).'], fix: 'ב-R1 הנתיב ל-192.168.2.0 הצביע על next hop לא קיים (10.0.0.3). צריך 10.0.0.2: no ip route 192.168.2.0 255.255.255.0 10.0.0.3, ואז ip route 192.168.2.0 255.255.255.0 10.0.0.2' },
  { k: 'vlan', apply: t => cfgRun(t.s1, 'en;conf t;vlan 99;int f0/1;switchport mode access;switchport access vlan 99;end'), h: ['הנתבים והמחשבים מוגדרים נכון. חפשו בסוויצ\'ים.', 'ב-SW1: show vlan brief. באיזה VLAN נמצא הפורט של PC1?'], fix: 'ב-SW1 הפורט f0/1 של PC1 היה ב-VLAN 99, והנתב נמצא ב-VLAN 1. התיקון: interface f0/1 ← switchport access vlan 1' },
  { k: 'ip', apply: t => cfgRun(t.r2, 'en;conf t;int g0/1;ip address 192.168.3.254 255.255.255.0;end'), h: ['הבעיה ברשת של PC2.', 'השוו את הכתובת של g0/1 ב-R2 לשער של PC2.'], fix: 'ב-R2 הממשק g0/1 קיבל כתובת של רשת אחרת (192.168.3.254). התיקון: interface g0/1 ← ip address 192.168.2.254 255.255.255.0' },
  { k: 'acl', apply: t => cfgRun(t.r2, 'en;conf t;access-list 10 deny 192.168.1.0 0.0.0.255;access-list 10 permit any;int g0/0;ip access-group 10 in;end'), h: ['כל הכתובות והנתיבים נכונים. משהו חוסם.', 'בדקו ב-R2: show access-lists ו-show ip interface.'], fix: 'ב-R2 היה ACL 10 על g0/0 (in) שחוסם את 192.168.1.0/24. התיקון: interface g0/0 ← no ip access-group 10 in' },
];
function buildTrouble(fk) {
  const t = topoTwo(); twoIfs(t.r1, t.r2); twoHosts(t.p1, t.p2);
  cfgRun(t.r1, 'en;conf t;ip route 192.168.2.0 255.255.255.0 10.0.0.2;end');
  cfgRun(t.r2, 'en;conf t;ip route 192.168.1.0 255.255.255.0 10.0.0.1;end');
  FAULTS.find(f => f.k == fk).apply(t)
}

/* ---------- opening a task in a new tab ---------- */
function taskOpen(kind, id) {
  save();
  T.names = T.names || [];
  const name = kind == 'ex' ? 'תרגיל: ' + EXS.find(x => x.id == id).title : 'מצא את התקלה';
  /* the same exercise again = start it over in its tab (no pile of tabs) */
  let j = T.names.indexOf(name);
  if (j < 0) { T.l.push(JSON.stringify({ d: [], l: [], n: 1, v2: 1 })); j = T.l.length - 1 }
  else T.l[j] = JSON.stringify({ d: [], l: [], n: 1, v2: 1 });
  go(j);
  S = { d: [], l: [], n: 1, v2: 1 };
  logs = {}; modes = {}; hist = [];
  if (kind == 'ex') EXS.find(x => x.id == id).build();
  else buildTrouble(id);
  S.task = { kind, id, res: [], hint: 0 };
  T.names[T.i] = name;
  S.logs = logs; S.modes = modes;
  sel.clear();
  save(); refresh(); tabs(); taskUI()
}
const ltab = () => { try { return localStorage.getItem('netlab-learn-tab') } catch (e) { return null } };
const DONE = () => { try { return JSON.parse(localStorage.getItem('netlab-done')) || {} } catch (e) { return {} } };
function markDone(id) { const o = DONE(); o[id] = 1; try { localStorage.setItem('netlab-done', JSON.stringify(o)) } catch (e) {} }

/* ---------- the floating task card ---------- */
function taskSteps() {
  const t = S.task;
  if (!t) return [];
  if (t.kind == 't') return t.steps.map(s => [teachText(s), () => teachOk(s), s.hint || '']);
  if (t.kind == 'ex') return EXS.find(x => x.id == t.id).steps;
  return [['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), '']]
}
/* the prompt before every command of a solution, as the terminal shows it: [[prompt, command], ...].
   at = the mode each device was left in (one solution may return to a device). tests/learn3.py compares it with the simulator */
function solPrompts(n, cmds, at) {
  const first = n.split(' ')[0], d = byName(first), host = d ? d.t == 'pc' || d.t == 'sv' : /^(PC|SRV|Server)/.test(first), o = at[first] || (at[first] = { name: first, m: '>' });
  if (cmds[0] == 'enable') o.m = '>';
  return cmds.map(c => {
    const was = o.ask || (host ? 'C:\\>' : o.name + o.m);
    o.ask = '';
    if (/^IP \S+ ·/.test(c)) return ['', c];
    let r;
    if (/^(ssh|telnet) /.test(c)) o.ask = 'Password:';
    else if (/^crypto key generate rsa$/.test(c)) o.ask = 'How many bits in the modulus [512]:';
    else if (c == 'enable' || c == 'end') o.m = '#';
    else if (c == 'configure terminal') o.m = '(config)#';
    else if (c == 'exit') o.m = /config-|-config/.test(o.m) ? '(config)#' : o.m == '(config)#' ? '#' : o.m;
    else if ((r = c.match(/^hostname (\S+)/))) o.name = r[1];
    else if (/config/.test(o.m)) {
      const k = [[/^interface range /, 'if-range'], [/^interface \S+\.\d+$/, 'subif'], [/^interface /, 'if'], [/^vlan \d/, 'vlan'], [/^line /, 'line'], [/^router /, 'router'], [/^ipv6 router /, 'rtr'], [/^ip dhcp pool /, 'dhcp'], [/^ip access-list extended /, 'ext-nacl'], [/^ip access-list standard /, 'std-nacl']].find(x => x[0].test(c));
      if (k) o.m = k[1] == 'dhcp' ? '(dhcp-config)#' : '(config-' + k[1] + ')#'
    }
    return [was, c]
  })
}
/* one row per command, with its prompt: a long command that wraps goes on further in, so it is not read as a new command.
   The prompts are not part of the copied text, so the commands can be pasted into the terminal */
const cmdRows = (n, c, at) => `<div class="cmds" dir="ltr">${solPrompts(n, c, at).map(([p, x]) => `<div>${p ? `<u>${esc(p)}</u> ` : ''}${esc(x)}</div>`).join('')}</div>`;
function taskUI() {
  let box = document.getElementById('task');
  const t = S.task;
  if (!t) { box?.remove(); return }
  if (!box) { box = document.createElement('div'); box.id = 'task'; document.body.append(box) }
  const ex = t.kind == 'ex' ? EXS.find(x => x.id == t.id) : null, st = taskSteps();
  const head = ex ? `<b>תרגיל: ${esc(ex.title)}</b><div class="ti">${fmt(ex.intro)}</div>${ex.about ? `<details class="tab"><summary>💡 מה לומדים כאן?</summary><div>${fmt(ex.about)}</div></details>` : ''}` :
    `<b>מצא את התקלה</b><div class="ti">הרשת עבדה, ומישהו שינה משהו אחד. PC1 כבר לא מצליח לעשות ping ל-PC2. מצאו את התקלה עם פקודות show ו-ipconfig, ותקנו אותה.</div>`;
  const items = st.map(([txt], i) => `<li class="${t.res[i] === true ? 'ok' : t.res[i] === false ? 'bad' : ''}">${fmt(txt, 1)}${t.res[i] === false && st[i][2] ? `<div class="th">${fmt(st[i][2])}</div>` : ''}</li>`).join('');
  let extra = '';
  if (t.kind == 'tr' && t.hint) { const f = FAULTS.find(x => x.k == t.id); extra = f.h.slice(0, t.hint).map((h, i) => `<div class="th">רמז ${i + 1}: ${fmt(h)}</div>`).join('') + (t.hint > f.h.length ? `<div class="th rev">${fmt(f.fix)}</div>` : '') }
  const at = {};
  if (t.kind == 'ex' && t.sol) extra = '<div class="sol">' + Object.entries(ex.sol).map(([n, c]) => `<div><b>${esc(n)}</b>${cmdRows(n, c, at)}</div>`).join('') + '</div>';
  const all = st.length && t.res.length == st.length && t.res.every(x => x === true);
  box.className = (t.min ? 'min ' : '') + (t.kind == 'ex' && t.sol ? 'wide' : '');
  box.innerHTML = `<div class="tb">${head}</div><ol>${items}</ol>${extra}${all ? '<div class="win">כל הכבוד! הכל עובד ✓</div>' : ''}
<div class="tbtn"><button id="tchk">בדוק</button>${t.kind == 'tr' ? `<button id="thint">${t.hint > FAULTS.find(x => x.k == t.id).h.length ? 'הסתר' : t.hint == FAULTS.find(x => x.k == t.id).h.length ? 'גלה את התקלה' : 'רמז'}</button>` : `<button id="tsol">${t.sol ? 'הסתר פתרון' : 'פתרון'}</button>`}<button id="tmin" title="מזער">${t.min ? '▢' : '–'}</button><button id="tx" title="סגירת התרגיל">×</button></div>`;
  taskPlace();
  $('#tchk').onclick = () => {
    t.res = st.map(s => { try { return !!s[1]() } catch (e) { return false } });
    if (t.res.every(x => x)) markDone((t.kind == 'ex' ? 'ex-' : 'tr-') + t.id);
    save(); draw(); panel(); taskUI()
  };
  if ($('#thint')) $('#thint').onclick = () => { const n = FAULTS.find(x => x.k == t.id).h.length; t.hint = t.hint > n ? 0 : t.hint + 1; save(); taskUI() };
  if ($('#tsol')) $('#tsol').onclick = () => { t.sol = !t.sol; save(); taskUI() };
  $('#tmin').onclick = () => { t.min = !t.min; save(); taskUI() };
  $('#tx').onclick = () => { delete S.task; save(); taskUI() }
}
function taskPlace() {
  const box = document.getElementById('task'), n = $('#net');
  if (!box || !n) return;
  const r = n.getBoundingClientRect();
  box.style.left = (r.left + 12) + 'px';
  box.style.top = (r.top + 12) + 'px';
  box.style.maxHeight = Math.max(120, r.height - 24) + 'px'
}
addEventListener('resize', taskPlace);
const drawTask0 = draw;
draw = function() { drawTask0.apply(this, arguments); if (S.task || document.getElementById('task')) { if (!document.getElementById('task') || document.getElementById('task').dataset.tab != T.i) { taskUI(); const b = document.getElementById('task'); if (b) b.dataset.tab = T.i } else taskPlace() } };

/* ---------- subnetting ---------- */
function subCalc(ip, len) {
  const a = num(ip) >>> 0, m = len ? (0xffffffff << (32 - len)) >>> 0 : 0, net = (a & m) >>> 0, bc = (net | ~m) >>> 0;
  const hosts = len >= 31 ? (len == 31 ? 2 : 1) : Math.pow(2, 32 - len) - 2;
  return { net: ipStr(net), bc: ipStr(bc), first: len >= 31 ? ipStr(net) : ipStr(net + 1), last: len >= 31 ? ipStr(bc) : ipStr(bc - 1), hosts, mask: pmask(len), wild: ipStr(~m), len }
}
function subRows(c) {
  return [['כתובת רשת', c.net + '/' + c.len], ['מסכה', c.mask], ['Wildcard', c.wild], ['Broadcast', c.bc], ['מחשב ראשון', c.first], ['מחשב אחרון', c.last], ['מספר מחשבים', c.hosts.toLocaleString('en')]]
    .map(([k, v]) => `<tr><td>${k}</td><td dir="ltr">${v}</td></tr>`).join('')
}
const QT = [
  ['net', 'מה כתובת הרשת?', c => c.net],
  ['bc', 'מה כתובת ה-broadcast?', c => c.bc],
  ['first', 'מה הכתובת הראשונה שאפשר לתת למחשב?', c => c.first],
  ['last', 'מה הכתובת האחרונה שאפשר לתת למחשב?', c => c.last],
  ['hosts', 'כמה מחשבים אפשר לחבר ברשת הזאת?', c => String(c.hosts)],
  ['mask', 'מה המסכה בכתיבה עשרונית?', c => c.mask],
  ['wild', 'מה ה-wildcard (בשביל OSPF או ACL)?', c => c.wild],
];
function quizNew() {
  const r = n => Math.floor(Math.random() * n), len = 20 + r(11);
  const ip = [[10, r(256), r(256), 1 + r(254)], [172, 16 + r(16), r(256), 1 + r(254)], [192, 168, r(256), 1 + r(254)]][r(3)].join('.');
  if (Math.random() < .2) {
    const need = [5, 10, 20, 25, 50, 60, 100, 120, 200, 500, 1000][r(11)];
    let L = 30; while (Math.pow(2, 32 - L) - 2 < need) L--;
    return { q: `צריך רשת עם לפחות ${need} מחשבים. מה ה-prefix הכי קטן שמספיק? (למשל /26)`, a: '/' + L, why: `/${L} נותן ${Math.pow(2, 32 - L) - 2} מחשבים (2 בחזקת ${32 - L}, פחות 2 לכתובת הרשת ול-broadcast).` }
  }
  const c = subCalc(ip, len), t = QT[r(QT.length)];
  return { q: `${ip}/${len}<br>${t[1]}`, a: t[2](c), why: 'הפירוט המלא:<table>' + subRows(c) + '</table>' }
}
const normAns = s => s.trim().replace(/\s+/g, '').replace(/^\/?(\d+)$/, (m, d) => m.startsWith('/') ? '/' + d : d).toLowerCase();

/* ---------- the learning window ---------- */
function learnOpen(tab) {
  if (arranging || document.getElementById('learnbox')) return;
  const m = document.createElement('div');
  m.id = 'learnbox';
  const done = DONE();
  /* exercises grouped by topic (cat, from 50-more-exercises.js), easiest first inside each topic */
  const LV = ['מתחילים', 'בינוני', 'מתקדם'], cats = typeof CATS != 'undefined' ? CATS : LV, keyOf = e => typeof CATS != 'undefined' ? e.cat : e.lvl;
  const exBtn = e => `<button class="lx${done['ex-' + e.id] ? ' done' : ''}" data-ex="${e.id}"><b><span>${done['ex-' + e.id] ? '✓ ' : ''}${fmt(e.title, 1)}</span><i class="lv lv${LV.indexOf(e.lvl)}">${e.lvl}</i></b><span>${esc(e.intro)}</span></button>`;
  const exDone = EXS.filter(e => done['ex-' + e.id]).length;
  const exHtml = `<div class="lprog"><div style="width:${Math.round(exDone * 100 / EXS.length)}%"></div></div><p class="lprogt">השלמתם ${exDone} מתוך ${EXS.length} תרגילים</p>` +
    cats.map(c => { const L = EXS.filter(e => keyOf(e) == c).sort((a, b) => LV.indexOf(a.lvl) - LV.indexOf(b.lvl)); return L.length ? `<h4>${esc(c)} <small>${L.filter(e => done['ex-' + e.id]).length}/${L.length}</small></h4>` + L.map(exBtn).join('') : '' }).join('');
  const trDone = FAULTS1().filter(f => done['tr-' + f.k]).length;
  m.innerHTML = `<div class="lbox"><div class="lhead"><b>למידה</b><div class="ltabs"><button data-t="ex">תרגילים</button><button data-t="tr">מצא את התקלה</button><button data-t="sub">Subnetting</button></div><button id="lclose" title="סגירה">×</button></div>
<div class="lpane" data-p="ex"><p>כל תרגיל נפתח בלשונית חדשה, עם משימות. כשמסיימים לוחצים "בדוק" ומקבלים ✓ או ✗ על כל משימה.</p>${exHtml}</div>
<div class="lpane" data-p="tr"><p>רשת עם שני נתבים שעבדה מצוין, ומישהו שינה בה דבר אחד. אתם לא יודעים מה. צריך למצוא ולתקן בעזרת פקודות show, ipconfig, ping וסימולציה, בדיוק כמו בשאלות התקלות במבחן.</p>
<p>יש ${FAULTS1().length} סוגי תקלות. פתרתם ${trDone} מהם.</p><button id="trgo" class="big">תן לי תקלה</button></div>
<div class="lpane" data-p="sub"><h4>מחשבון</h4><div class="srow" dir="ltr"><input id="sip" value="192.168.1.77" spellcheck="false"><span>/</span><input id="slen" type="number" min="0" max="32" value="26"></div><table id="sres"></table>
<h4>חידון</h4><div id="qq"></div><div class="srow" dir="ltr"><input id="qa" spellcheck="false" placeholder="תשובה"><button id="qok">בדוק</button><button id="qnext">שאלה אחרת</button></div><div id="qr"></div><div id="qs"></div></div></div>`;
  document.body.append(m);
  const show = k => { m.querySelectorAll('.ltabs button').forEach(b => b.classList.toggle('on', b.dataset.t == k)); m.querySelectorAll('.lpane').forEach(p => p.hidden = p.dataset.p != k); try { localStorage.setItem('netlab-learn-tab', k) } catch (e) {} };
  m.querySelectorAll('.ltabs button').forEach(b => b.onclick = () => show(b.dataset.t));
  show(tab || ltab() || 'ex');
  const close = () => m.remove();
  $('#lclose').onclick = close;
  m.onclick = e => { if (e.target == m) close() };
  m.addEventListener('keydown', e => { if (e.key == 'Escape') close() });
  m.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { close(); taskOpen('ex', b.dataset.ex) });
  $('#trgo').onclick = () => {
    const d = DONE(), left = FAULTS1().filter(f => !d['tr-' + f.k]), pool = left.length ? left : FAULTS1();
    close(); taskOpen('tr', pool[Math.floor(Math.random() * pool.length)].k)
  };
  const calc = () => {
    const ip = $('#sip').value.trim(), len = +$('#slen').value;
    $('#sres').innerHTML = num(ip) != null && /^\d+\.\d+\.\d+\.\d+$/.test(ip) && len >= 0 && len <= 32 ? subRows(subCalc(ip, len)) : '<tr><td>כתובת לא תקינה</td></tr>'
  };
  $('#sip').oninput = $('#slen').oninput = calc;
  calc();
  let Q, score = [0, 0];
  const next = () => { Q = quizNew(); $('#qq').innerHTML = Q.q; $('#qa').value = ''; $('#qr').innerHTML = ''; $('#qa').focus() };
  const ok = () => {
    if (!$('#qa').value.trim() || $('#qr').innerHTML) return;
    const good = normAns($('#qa').value) == normAns(Q.a);
    score[1]++; if (good) score[0]++;
    $('#qr').innerHTML = (good ? '<b class="good">נכון! ✓</b>' : `<b class="bad">לא נכון. התשובה: <span dir="ltr">${esc(Q.a)}</span></b>`) + '<div>' + Q.why + '</div>';
    $('#qs').textContent = `ניקוד: ${score[0]} מתוך ${score[1]}`
  };
  $('#qok').onclick = ok;
  $('#qnext').onclick = next;
  $('#qa').onkeydown = e => { if (e.key == 'Enter') $('#qr').innerHTML ? next() : ok() };
  next();
  if ((tab || ltab()) != 'sub') $('#qa').blur()
}
$('#audit').insertAdjacentHTML('beforebegin', '<button id="learn">למידה</button>');
$('#learn').onclick = () => learnOpen();

/* ---------- a one-line Hebrew explanation of the command being typed ---------- */
const EXPL = [
  ['r', /^network \S+ \S+ area/, 'מפעיל OSPF על הממשקים שבטווח (wildcard) ומשייך אותם לאזור'],
  ['r', /^network/, 'מכריז על הרשת בפרוטוקול הניתוב (הממשקים שבה ישתתפו)'],
  ['d', /^network/, 'הרשת שממנה ה-pool מחלק כתובות'],
  ['d', /^default-router/, 'השער (default gateway) שהמחשבים יקבלו'],
  ['d', /^dns-server/, 'שרת ה-DNS שהמחשבים יקבלו'],
  ['d', /^lease/, 'לכמה זמן הכתובת ניתנת'],
  ['v', /^name/, 'נותן שם ל-VLAN'],
  ['l', /^password/, 'סיסמה לכניסה דרך הקו הזה'],
  ['l', /^login local/, 'כניסה עם שם משתמש וסיסמה מהרשימה של username'],
  ['l', /^login/, 'דורש את הסיסמה של הקו בכניסה'],
  ['l', /^transport input/, 'אילו פרוטוקולים מותרים לגישה מרחוק (ssh / telnet)'],
  ['l', /^exec-timeout/, 'ניתוק אוטומטי אחרי זמן בלי פעילות'],
  ['l', /^logging synchronous/, 'הודעות מערכת לא יקטעו את מה שמקלידים'],
  ['', /^enable secret/, 'סיסמה מוצפנת לכניסה למצב privileged (#)'],
  ['', /^enable password/, 'סיסמה לא מוצפנת למצב privileged. עדיף enable secret'],
  ['', /^enable/, 'כניסה למצב privileged (#), שם אפשר לראות הכל ולהיכנס להגדרות'],
  ['', /^disable/, 'חזרה למצב user (>)'],
  ['', /^configure terminal/, 'כניסה למצב הגדרות גלובלי (config)'],
  ['', /^interface range/, 'הגדרה של כמה ממשקים בבת אחת'],
  ['', /^interface vlan/, 'ממשק וירטואלי (SVI) של VLAN: כתובת לניהול הסוויץ\' או לניתוב בין VLANים'],
  ['', /^interface \S+\.\d+/, 'תת-ממשק (subinterface), בשביל router-on-a-stick'],
  ['', /^interface loopback/, 'ממשק וירטואלי שתמיד up, טוב ל-router-id ולבדיקות'],
  ['', /^interface/, 'כניסה להגדרות של ממשק (פורט)'],
  ['', /^ip address dhcp/, 'הממשק יקבל כתובת משרת DHCP'],
  ['', /^ip address/, 'נותן לממשק כתובת IP ומסכה'],
  ['', /^no shutdown/, 'מדליק את הממשק (בנתב הממשקים כבויים כברירת מחדל)'],
  ['', /^shutdown/, 'מכבה את הממשק'],
  ['', /^hostname/, 'משנה את שם המכשיר'],
  ['', /^service password-encryption/, 'מצפין (בהצפנה חלשה) את כל הסיסמאות שמופיעות בקונפיגורציה'],
  ['', /^banner motd/, 'הודעה שמוצגת לכל מי שמתחבר'],
  ['', /^line console/, 'הגדרות של כניסה דרך כבל הקונסול'],
  ['', /^line vty/, 'הגדרות של גישה מרחוק (Telnet / SSH)'],
  ['', /^username/, 'יוצר משתמש מקומי עם סיסמה'],
  ['', /^ip domain-name/, 'שם דומיין, נדרש כדי ליצור מפתח RSA ל-SSH'],
  ['', /^crypto key generate rsa/, 'יוצר מפתח הצפנה, בלעדיו SSH לא עובד'],
  ['', /^ip ssh version/, 'קובע את גרסת ה-SSH (2 היא הבטוחה)'],
  ['', /^no ip domain-lookup/, 'מילה לא מוכרת לא תיחשב שם של מחשב (חוסך המתנה על טעויות הקלדה)'],
  ['', /^vlan/, 'יוצר VLAN ונכנס להגדרות שלו'],
  ['', /^switchport mode access/, 'הפורט מחובר למכשיר קצה ושייך ל-VLAN אחד'],
  ['', /^switchport mode trunk/, 'הפורט מעביר כמה VLANים עם תג 802.1Q (בין סוויצ\'ים או לנתב)'],
  ['', /^switchport mode dynamic/, 'DTP: הפורט מנסה להחליט לבד אם להיות trunk'],
  ['', /^no switchport access vlan/, 'מחזיר את הפורט ל-VLAN 1 (ברירת המחדל)'],
  ['', /^switchport access vlan/, 'משייך את הפורט ל-VLAN'],
  ['', /^switchport trunk allowed vlan/, 'אילו VLANים מותר להעביר ב-trunk'],
  ['', /^switchport trunk native vlan/, 'ה-VLAN שעובר ב-trunk בלי תג'],
  ['', /^switchport nonegotiate/, 'מכבה DTP בפורט'],
  ['', /^switchport voice vlan/, 'VLAN נפרד לטלפון IP'],
  ['', /^switchport port-security maximum/, 'כמה כתובות MAC מותרות בפורט'],
  ['', /^switchport port-security violation/, 'מה קורה כשמכשיר לא מורשה מתחבר (shutdown / restrict / protect)'],
  ['', /^switchport port-security mac-address sticky/, 'הסוויץ\' זוכר את ה-MAC הראשון שמתחבר'],
  ['', /^switchport port-security/, 'מגביל אילו מכשירים (MAC) מותר לחבר לפורט'],
  ['', /^no switchport/, 'הופך את הפורט בסוויץ\' L3 לפורט של נתב (אפשר לתת לו IP)'],
  ['', /^spanning-tree portfast/, 'הפורט עולה מיד בלי לחכות ל-STP. רק לפורטים של מחשבים'],
  ['', /^spanning-tree bpduguard/, 'מכבה את הפורט אם מגיע אליו BPDU (סוויץ\' שחובר בטעות)'],
  ['', /^spanning-tree mode/, 'בוחר את סוג ה-STP (pvst / rapid-pvst)'],
  ['', /^spanning-tree vlan \S+ root/, 'הופך את הסוויץ\' ל-root bridge של ה-VLAN'],
  ['', /^spanning-tree vlan \S+ priority/, 'עדיפות STP: נמוך יותר = סיכוי גבוה יותר להיות root'],
  ['', /^channel-group/, 'מצרף את הפורט ל-EtherChannel (כמה כבלים שמתנהגים כאחד)'],
  ['', /^encapsulation dot1q/, 'תת-הממשק מטפל בתעבורה עם התג של ה-VLAN הזה'],
  ['', /^ip route 0\.0\.0\.0 0\.0\.0\.0/, 'נתיב ברירת מחדל: לאן לשלוח כל מה שאין לו נתיב אחר'],
  ['', /^ip route/, 'נתיב סטטי: לרשת הזאת שולחים דרך הכתובת הזאת (next hop)'],
  ['', /^ipv6 route/, 'נתיב סטטי ב-IPv6'],
  ['', /^ip routing/, 'מפעיל ניתוב בסוויץ\' L3'],
  ['', /^ip default-gateway/, 'השער של הסוויץ\' עצמו (לניהול מרחוק)'],
  ['', /^router ospf/, 'מפעיל OSPF. המספר הוא מזהה תהליך מקומי בלבד'],
  ['', /^router rip/, 'מפעיל RIP'],
  ['', /^router eigrp/, 'מפעיל EIGRP. המספר (AS) חייב להיות זהה בשכנים'],
  ['', /^router-id/, 'מזהה הנתב ב-OSPF, בצורה של כתובת IP'],
  ['', /^passive-interface/, 'לא שולח הודעות ניתוב בממשק הזה (בדרך כלל לכיוון המחשבים)'],
  ['', /^default-information originate/, 'מפיץ את נתיב ברירת המחדל לשאר הנתבים'],
  ['', /^version 2/, 'RIP גרסה 2 (תומך במסכות שונות)'],
  ['', /^no auto-summary/, 'לא לסכם רשתות לפי class'],
  ['', /^ip ospf cost/, 'עלות הממשק ב-OSPF (נמוך יותר = מועדף)'],
  ['', /^ip ospf priority/, 'עדיפות לבחירת DR. 0 = לא ייבחר אף פעם'],
  ['', /^ip dhcp pool/, 'יוצר מאגר כתובות DHCP ונכנס להגדרות שלו'],
  ['', /^ip dhcp excluded-address/, 'כתובות שה-DHCP לא יחלק (של הנתב, שרתים וכו\')'],
  ['', /^ip helper-address/, 'מעביר בקשות DHCP לשרת שנמצא ברשת אחרת'],
  ['', /^ip dhcp snooping trust/, 'מסמן פורט שמותר להגיע ממנו שרת DHCP'],
  ['', /^ip dhcp snooping/, 'הגנה מפני שרת DHCP מזויף'],
  ['', /^access-list \d+ (permit|deny)/, 'שורה ב-ACL. נבדקות לפי הסדר, ובסוף יש deny all סמוי'],
  ['', /^ip access-list/, 'יוצר ACL עם שם'],
  ['', /^ip access-group/, 'מחבר ACL לממשק, בכניסה (in) או ביציאה (out)'],
  ['', /^access-class/, 'מחבר ACL לקווי vty: מי מורשה להתחבר מרחוק'],
  ['', /^ip nat inside source static/, 'NAT סטטי: כתובת פנימית אחת ↔ כתובת חיצונית אחת'],
  ['', /^ip nat inside source list .* overload/, 'PAT: הרבה מחשבים יוצאים לאינטרנט דרך כתובת אחת'],
  ['', /^ip nat inside source/, 'כלל NAT: אילו כתובות פנימיות מתורגמות'],
  ['', /^ip nat inside/, 'מסמן את הממשק כצד הפנימי של ה-NAT'],
  ['', /^ip nat outside/, 'מסמן את הממשק כצד החיצוני של ה-NAT'],
  ['', /^ip nat pool/, 'מאגר כתובות חיצוניות ל-NAT'],
  ['', /^standby \d+ ip/, 'HSRP: הכתובת הווירטואלית שתשמש כשער למחשבים'],
  ['', /^standby \d+ priority/, 'HSRP: עדיפות. הגבוה יהיה active'],
  ['', /^standby \d+ preempt/, 'HSRP: מחזיר את התפקיד כשהנתב חוזר לפעול'],
  ['', /^ipv6 unicast-routing/, 'מפעיל ניתוב IPv6 בנתב'],
  ['', /^ipv6 address/, 'נותן לממשק כתובת IPv6'],
  ['', /^cdp run/, 'מפעיל CDP: גילוי שכנים של Cisco'],
  ['', /^lldp run/, 'מפעיל LLDP: גילוי שכנים סטנדרטי'],
  ['', /^ntp server/, 'מסנכרן את השעון מול שרת NTP'],
  ['', /^logging/, 'לאן נשלחות הודעות המערכת (syslog)'],
  ['', /^description/, 'תיאור חופשי לממשק'],
  ['', /^duplex/, 'קובע half או full duplex'],
  ['', /^speed/, 'קובע את מהירות הפורט'],
  ['', /^show running-config/, 'הקונפיגורציה שפועלת עכשיו (בזיכרון)'],
  ['', /^show startup-config/, 'הקונפיגורציה השמורה, שתיטען אחרי הפעלה מחדש'],
  ['', /^show ip interface brief/, 'טבלה קצרה: כל הממשקים, הכתובות, ואם הם up או down'],
  ['', /^show ip interface/, 'פירוט IP של הממשקים, כולל ACL מחוברים'],
  ['', /^show interfaces trunk/, 'אילו פורטים הם trunk ואילו VLANים עוברים בהם'],
  ['', /^show interfaces status/, 'מצב כל הפורטים, VLAN, מהירות ו-duplex'],
  ['', /^show interfaces/, 'פירוט מלא של הממשקים: מצב, MAC, שגיאות'],
  ['', /^show ip route/, 'טבלת הניתוב: לאן הנתב שולח כל רשת (C, S, O...)'],
  ['', /^show ip ospf neighbor/, 'השכנים ב-OSPF. צריך לראות FULL'],
  ['', /^show ip ospf/, 'מידע על תהליך ה-OSPF'],
  ['', /^show ip protocols/, 'אילו פרוטוקולי ניתוב פועלים ועל אילו רשתות'],
  ['', /^show vlan/, 'רשימת ה-VLANים ואילו פורטים בכל אחד'],
  ['', /^show mac address-table/, 'טבלת ה-MAC של הסוויץ\': איזה מכשיר מאחורי כל פורט'],
  ['', /^show arp/, 'טבלת ARP: איזה MAC שייך לכל IP'],
  ['', /^show spanning-tree/, 'מצב STP: מי ה-root ואילו פורטים חסומים'],
  ['', /^show cdp neighbors/, 'המכשירים של Cisco שמחוברים ישירות'],
  ['', /^show lldp neighbors/, 'המכשירים שמחוברים ישירות (LLDP)'],
  ['', /^show access-lists/, 'כל ה-ACLים והשורות שלהם'],
  ['', /^show ip nat translations/, 'התרגומים הפעילים של NAT'],
  ['', /^show ip dhcp binding/, 'אילו כתובות ה-DHCP כבר חילק ולמי'],
  ['', /^show standby/, 'מצב HSRP: מי active ומי standby'],
  ['', /^show etherchannel/, 'מצב ה-EtherChannel'],
  ['', /^show port-security/, 'מצב אבטחת הפורטים'],
  ['', /^show version/, 'גרסת IOS, דגם וזמן פעילות'],
  ['', /^show clock/, 'השעה במכשיר'],
  ['', /^show history/, 'הפקודות האחרונות שהוקלדו'],
  ['', /^show/, 'פקודות show מציגות מידע ולא משנות כלום'],
  ['', /^copy running-config startup-config/, 'שומר את ההגדרות כדי שיישארו אחרי הפעלה מחדש'],
  ['', /^write/, 'שומר את ההגדרות (כמו copy run start)'],
  ['', /^erase startup-config/, 'מוחק את ההגדרות השמורות'],
  ['', /^reload/, 'מפעיל את המכשיר מחדש'],
  ['', /^end/, 'חזרה ישירה למצב privileged (#)'],
  ['', /^exit/, 'יציאה שלב אחד אחורה'],
  ['', /^ping/, 'שולח ICMP echo ובודק אם יש תשובה (!!!!! = הצלחה, ..... = כישלון)'],
  ['', /^traceroute|^tracert/, 'מראה את כל הנתבים בדרך ליעד'],
  ['', /^telnet/, 'התחברות מרחוק לא מוצפנת'],
  ['', /^ssh/, 'התחברות מרחוק מוצפנת'],
  ['', /^ipconfig \/all/, 'כל פרטי הרשת של המחשב, כולל MAC ו-DNS'],
  ['', /^ipconfig \/renew/, 'מבקש כתובת חדשה משרת DHCP'],
  ['', /^ipconfig \/release/, 'משחרר את הכתובת שהתקבלה מ-DHCP'],
  ['', /^ipconfig/, 'מציג את כתובת ה-IP, המסכה והשער של המחשב'],
  ['', /^arp -a/, 'טבלת ה-ARP של המחשב'],
  ['', /^nslookup/, 'שואל את שרת ה-DNS מה הכתובת של שם'],
  ['', /^debug/, 'מציג אירועים בזמן אמת (undebug all כדי לעצור)'],
  ['', /^clock set/, 'קובע את השעה במכשיר'],
];
function explain(d, line) {
  let c = line.trim().replace(/^do\s+/i, '');
  if (!c || /\?$/.test(c)) return '';
  let neg = false;
  const m = modes[d.id]?.m || '>';
  if (d.t == 'rt' || d.t == 'sw') {
    const k = check(c, d, /^\s*do\s/i.test(line) ? '#' : m);
    if (k.t) c = k.t;
    else if (k.err == 'amb') return 'קיצור לא חד-משמעי: יש כמה פקודות שמתחילות כך. הוסיפו אותיות או הקישו ?';
  }
  c = c.toLowerCase();
  if (/^no /.test(c) && !/^no (shutdown|switchport|ip domain-lookup|auto-summary)/.test(c)) { neg = true; c = c.slice(3) }
  const hit = EXPL.find(([md, re]) => (!md || md == m) && re.test(c));
  return hit ? (neg ? 'מבטל: ' : '') + hit[2] : ''
}
const panelLearn0 = panel;
panel = function() {
  panelLearn0.apply(this, arguments);
  const i = $('#cmd'), d = cur();
  if (!i || !d || document.getElementById('cmdx')) return;
  (i.parentElement && getComputedStyle(i.parentElement).display == 'flex' ? i.parentElement : i).insertAdjacentHTML('afterend', '<div id="cmdx" aria-live="polite"></div>');
  const x = $('#cmdx'), upd = () => { x.textContent = explain(d, i.value) };
  i.addEventListener('input', upd);
  i.addEventListener('keyup', e => { if (e.key == 'Enter' || e.key == 'Tab' || e.key == 'ArrowUp' || e.key == 'ArrowDown') upd() })
};
/* remember a successful SSH login during an exercise (the user may exit the session before "בדוק") */
const outLearn0 = out;
out = function(d) { const r = outLearn0.apply(this, arguments); if (S.task && !S.task.ssh && modes[d.id]?.rem?.kind == 'ssh') S.task.ssh = true; return r };
