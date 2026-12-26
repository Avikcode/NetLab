/* More learning exercises, grouped by topic (cat) and level (lvl).
   Each one: build() makes the network, steps = [task, check, hint], sol = the commands per device,
   about = a short plain explanation of the idea behind the exercise.
   Checks look at behaviour (ping, show output) or at the running-config text, so they follow
   what the user really typed. Every exercise is tested: before the solution the checks fail,
   after it they all pass (tests/learn3.py). */

/* ---------- helpers for checks ---------- */
const cfgOf = n => { const d = byName(n); try { return d ? config(d) : '' } catch (e) { return '' } };
const cfgHas = (n, re) => re.test(cfgOf(n));
/* the output of a show/ping command, without touching what the user sees in that device's terminal */
function outOf(n, cmd) {
  const d = byName(n);
  if (!d) return '';
  const L = logs[d.id], M = modes[d.id];
  logs[d.id] = '';
  modes[d.id] = { m: d.t == 'pc' || d.t == 'sv' ? '>' : '#', p: 0 };
  let t = '';
  try { run(d, cmd); t = logs[d.id] || '' } catch (e) {}
  logs[d.id] = L;
  if (M) modes[d.id] = M; else delete modes[d.id];
  return t
}
const lineOf = (n, re) => Object.entries(byName(n)?.lines || {}).find(([k]) => re.test(k))?.[1];
const ipOf = n => byName(n)?.if?.[0]?.ip || '';
const sameLink = (a, b) => S.l.filter(l => (l.a == byName(a)?.id && l.b == byName(b)?.id) || (l.b == byName(a)?.id && l.a == byName(b)?.id));
function lnew3650(name, x, y) { const d = lnew('sw', name, x, y); d.model = '3650'; return d }
/* a small "internet": an ISP router with 8.8.8.8 on a loopback */
function ispRouter(x, y, toLan) {
  const isp = lnew('rt', 'ISP', x, y);
  cfgRun(isp, 'en;conf t;int g0/0;ip address 203.0.113.2 255.255.255.248;no shut;int loopback 0;ip address 8.8.8.8 255.255.255.255' + (toLan ? ';ip route 192.168.1.0 255.255.255.0 203.0.113.1' : '') + ';end');
  return isp
}

/* ---------- topics for the exercise list ---------- */
const CATS = ['יסודות', 'סוויצ\'ים ו-VLAN', 'ניתוב', 'OSPF', 'שירותי IP', 'אבטחה', 'IPv6'];
const CAT0 = { basic: 'יסודות', two: 'ניתוב', vlan: 'סוויצ\'ים ו-VLAN', roas: 'סוויצ\'ים ו-VLAN', static: 'ניתוב', ospf: 'OSPF', dhcp: 'שירותי IP', ssh: 'אבטחה' };
const ABOUT0 = {
  basic: 'נתב חדש לא יודע כלום: אין לו שם, אין סיסמה והממשקים כבויים. כאן עושים את ההגדרות הראשונות שעושים לכל נתב.',
  two: 'נתב מחבר בין רשתות שונות. לכל ממשק של הנתב יש כתובת ברשת שמחוברת אליו, וזו הכתובת שהמחשבים ברשת הזאת משתמשים בה כשער (default gateway).',
  vlan: 'VLAN מחלק סוויץ\' אחד לכמה רשתות נפרדות. מחשבים ב-VLAN שונים לא רואים זה את זה, גם אם הם על אותו סוויץ\'.',
  roas: 'כדי שמחשבים ב-VLANים שונים ידברו, צריך נתב. במקום כבל לכל VLAN, משתמשים בכבל אחד (trunk) ובתת-ממשק לכל VLAN.',
  static: 'נתב מכיר מעצמו רק רשתות שמחוברות אליו. לרשת רחוקה צריך להגיד לו לאן לשלוח: ip route רשת מסכה next-hop.',
  ospf: 'OSPF הוא פרוטוקול ניתוב דינמי: הנתבים מספרים זה לזה על הרשתות שלהם, וכל אחד בונה לבד את טבלת הניתוב.',
  dhcp: 'DHCP נותן למחשבים כתובת, מסכה, שער ו-DNS אוטומטית, כדי שלא צריך להגדיר כל מחשב ביד.',
  ssh: 'SSH הוא חיבור מרחוק מוצפן לנתב. צריך שם דומיין ומפתח RSA (בשביל ההצפנה) ומשתמש עם סיסמה.'
};
EXS.forEach(e => { e.cat = e.cat || CAT0[e.id] || 'יסודות'; e.about = e.about || ABOUT0[e.id] || '' });

EXS.push({
  id: 'pcs', cat: 'יסודות', lvl: 'מתחילים', title: 'שני מחשבים וסוויץ\'',
  intro: 'שני מחשבים מחוברים לסוויץ\'. תנו להם כתובות באותה רשת ובדקו שהם מדברים.',
  about: 'סוויץ\' מחבר מחשבים שנמצאים באותה רשת. כשכל המחשבים באותה רשת (למשל 192.168.1.x עם מסכה 255.255.255.0) לא צריך נתב בכלל.',
  build() { const s = lnew('sw', 'SW1', 500, 260), a = lnew('pc', 'PC1', 330, 440), b = lnew('pc', 'PC2', 670, 440); connect(s, a); connect(s, b) },
  steps: [
    ['PC1: כתובת 192.168.1.10 ומסכה 255.255.255.0', () => ipOf('PC1') == '192.168.1.10' && byName('PC1').if[0].mask == '255.255.255.0', 'לחצו על PC1 ומלאו "כתובת IP" ו"מסכה" בצד'],
    ['PC2: כתובת 192.168.1.20 ומסכה 255.255.255.0', () => ipOf('PC2') == '192.168.1.20' && byName('PC2').if[0].mask == '255.255.255.0', 'אותה רשת (192.168.1), מספר אחר בסוף'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), 'בשורת הפקודה של PC1: ping 192.168.1.20'],
  ],
  sol: { PC1: ['IP 192.168.1.10 · מסכה 255.255.255.0'], PC2: ['IP 192.168.1.20 · מסכה 255.255.255.0'] }
}, {
  id: 'pwd', cat: 'יסודות', lvl: 'מתחילים', title: 'סיסמאות לקונסול ול-Telnet',
  intro: 'מגנים על הנתב: סיסמה לכבל הקונסול, סיסמה לגישה מרחוק, והצפנה של כל הסיסמאות.',
  about: 'line console 0 הוא הכניסה עם כבל ישירות לנתב. line vty 0 4 הם 5 החיבורים מרחוק (Telnet/SSH). login אומר "תבקש סיסמה". service password-encryption מסתיר את הסיסמאות ב-show run.',
  build() { const { p1, r } = topoLan(); cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;end'); hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254') },
  steps: [
    ['קונסול: סיסמה cisco ו-login', () => lineOf('R1', /^con/)?.password == 'cisco' && !!lineOf('R1', /^con/)?.login, 'line console 0 ← password cisco ← login'],
    ['vty 0 4: סיסמה class ו-login', () => lineOf('R1', /^vty/)?.password == 'class' && !!lineOf('R1', /^vty/)?.login, 'line vty 0 4 ← password class ← login'],
    ['סיסמה מוצפנת ל-enable: secret', () => !!byName('R1').secret, 'enable secret secret'],
    ['כל הסיסמאות מוצפנות ב-show run', () => !!byName('R1')?.pwenc && / password 7 /.test(cfgOf('R1')), 'service password-encryption'],
    ['PC1 מתחבר ב-Telnet לנתב (השאירו את החיבור פתוח ולחצו "בדוק")', () => modes[byName('PC1').id]?.rem?.kind == 'telnet' || !!S.task?.tel, 'בשורת הפקודה של PC1: telnet 192.168.1.254 ואז הסיסמה class'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'line console 0', 'password cisco', 'login', 'line vty 0 4', 'password class', 'login', 'exit', 'enable secret secret', 'service password-encryption', 'end'], PC1: ['telnet 192.168.1.254', 'class   (הסיסמה)'] }
}, {
  id: 'save', cat: 'יסודות', lvl: 'מתחילים', title: 'תיאור, באנר ושמירה',
  intro: 'מוסיפים תיאור לממשק, הודעה למי שמתחבר, ושומרים את ההגדרות כדי שלא ילכו לאיבוד באתחול.',
  about: 'running-config הוא מה שרץ עכשיו בזיכרון, ו-startup-config הוא מה שנטען אחרי אתחול. אם לא שומרים (copy run start), אחרי reload הכל נמחק.',
  build() { const { p1, r } = topoLan(); cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;end'); hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254') },
  steps: [
    ['ל-g0/0 יש תיאור: LAN', () => /interface (g0\/0|GigabitEthernet0\/0)\n(?: [^\n]*\n)*? description LAN/.test(cfgOf('R1') + '\n'), 'interface g0/0 ← description LAN'],
    ['באנר: banner motd #Authorized only#', () => cfgHas('R1', /^banner motd/m), 'banner motd #Authorized only#'],
    ['ההגדרות נשמרו ל-startup-config', () => /description LAN/.test(outOf('R1', 'show startup-config')), 'copy running-config startup-config (או write memory)'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'interface g0/0', 'description LAN', 'exit', 'banner motd #Authorized only#', 'end', 'copy running-config startup-config'] }
}, {
  id: 'trunk', cat: 'סוויצ\'ים ו-VLAN', lvl: 'מתחילים', title: 'Trunk בין שני סוויצ\'ים',
  intro: 'PC1 ו-PC2 שניהם ב-VLAN 10, אבל כל אחד על סוויץ\' אחר. SW1 כבר מוכן. מגדירים את SW2 ואת ה-trunk ביניהם.',
  about: 'trunk הוא כבל שמעביר כמה VLANים יחד. כל מסגרת מקבלת תג (802.1Q) עם מספר ה-VLAN שלה, כדי שהסוויץ\' בצד השני ידע לאן היא שייכת.',
  build() {
    const s1 = lnew('sw', 'SW1', 330, 300), s2 = lnew('sw', 'SW2', 680, 300), a = lnew('pc', 'PC1', 330, 480), b = lnew('pc', 'PC2', 680, 480);
    connect(s1, a); connect(s2, b); connect(s1, s2);
    cfgRun(s1, 'en;conf t;vlan 10;name SALES;int f0/1;switchport mode access;switchport access vlan 10;end');
    hostSet(a, '192.168.10.11', '255.255.255.0'); hostSet(b, '192.168.10.12', '255.255.255.0')
  },
  steps: [
    ['ב-SW2 יש VLAN 10', () => (byName('SW2').vlans || {})[10] != null, 'ב-SW2: vlan 10 ← name SALES'],
    ['ב-SW2 הפורט f0/1 (של PC2) ב-VLAN 10', () => swp('SW2', 0).vlan == 10, 'interface f0/1 ← switchport mode access ← switchport access vlan 10'],
    ['f0/2 בשני הסוויצ\'ים במצב trunk', () => swp('SW1', 1).mode == 'trunk' && swp('SW2', 1).mode == 'trunk', 'בשני הסוויצ\'ים: interface f0/2 ← switchport mode trunk'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), 'show interfaces trunk: VLAN 10 צריך להופיע ברשימה'],
  ],
  sol: { SW2: ['enable', 'configure terminal', 'vlan 10', 'name SALES', 'interface f0/1', 'switchport mode access', 'switchport access vlan 10', 'interface f0/2', 'switchport mode trunk', 'end'], SW1: ['enable', 'configure terminal', 'interface f0/2', 'switchport mode trunk', 'end'] }
}, {
  id: 'native', cat: 'סוויצ\'ים ו-VLAN', lvl: 'בינוני', title: 'Native VLAN ו-VLANים מותרים',
  intro: 'ה-trunk כבר עובד. משפרים את האבטחה שלו: native VLAN 99 במקום 1, ורק VLANים 10 ו-99 עוברים.',
  about: 'ב-trunk, מסגרות של ה-native VLAN עוברות בלי תג. ברירת המחדל היא VLAN 1, ולכן מקובל להעביר אותו ל-VLAN שלא משתמשים בו. allowed vlan מגביל אילו VLANים עוברים בכבל.',
  build() {
    const s1 = lnew('sw', 'SW1', 330, 300), s2 = lnew('sw', 'SW2', 680, 300), a = lnew('pc', 'PC1', 330, 480), b = lnew('pc', 'PC2', 680, 480);
    connect(s1, a); connect(s2, b); connect(s1, s2);
    [s1, s2].forEach(s => cfgRun(s, 'en;conf t;vlan 10;vlan 99;name NATIVE;int f0/1;switchport mode access;switchport access vlan 10;int f0/2;switchport mode trunk;end'));
    hostSet(a, '192.168.10.11', '255.255.255.0'); hostSet(b, '192.168.10.12', '255.255.255.0')
  },
  steps: [
    ['native VLAN 99 ב-f0/2 בשני הסוויצ\'ים', () => ['SW1', 'SW2'].every(n => swp(n, 1).native == 99), 'interface f0/2 ← switchport trunk native vlan 99 (בשני הסוויצ\'ים, אחרת יש native VLAN mismatch)'],
    ['רק VLANים 10 ו-99 מותרים ב-trunk (בשניהם)', () => ['SW1', 'SW2'].every(n => /switchport trunk allowed vlan 10,99\b/.test(cfgOf(n))), 'switchport trunk allowed vlan 10,99'],
    ['PC1 עדיין מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), 'אם נכשל: בדקו ש-VLAN 10 ברשימת ה-allowed בשני הצדדים'],
  ],
  sol: { SW1: ['enable', 'configure terminal', 'interface f0/2', 'switchport trunk native vlan 99', 'switchport trunk allowed vlan 10,99', 'end'], SW2: ['enable', 'configure terminal', 'interface f0/2', 'switchport trunk native vlan 99', 'switchport trunk allowed vlan 10,99', 'end'] }
}, {
  id: 'stp', cat: 'סוויצ\'ים ו-VLAN', lvl: 'בינוני', title: 'בחירת Root Bridge ב-STP',
  intro: 'שלושה סוויצ\'ים במשולש: יש לולאה, ו-STP חוסם פורט אחד (הנורה הכתומה). תדאגו ש-SW3 יהיה ה-root.',
  about: 'STP מונע לולאות: הוא בוחר סוויץ\' אחד כ-root (העדיפות הכי נמוכה, ואם שווה אז ה-MAC הכי נמוך) וחוסם פורטים שיוצרים לולאה. root primary מוריד את העדיפות כך שהסוויץ\' ינצח.',
  build() {
    const a = lnew('sw', 'SW1', 300, 280), b = lnew('sw', 'SW2', 700, 280), c = lnew('sw', 'SW3', 500, 470);
    connect(a, b); connect(b, c); connect(c, a)
  },
  steps: [
    ['SW3 הוא ה-root של VLAN 1', () => /This bridge is the root/.test(outOf('SW3', 'show spanning-tree vlan 1')), 'ב-SW3: spanning-tree vlan 1 root primary (או spanning-tree vlan 1 priority 4096)'],
    ['העדיפות של SW3 נמוכה מ-32768', () => cfgHas('SW3', /spanning-tree vlan 1 (priority \d+|root primary)/), 'show spanning-tree ב-SW3: Bridge ID Priority'],
    ['SW3 לא חוסם אף פורט (ב-root כל הפורטים Designated)', () => !/ BLK /.test(outOf('SW3', 'show spanning-tree vlan 1')), 'ב-root כל הפורטים FWD. ראו איפה הנורה הכתומה עברה'],
  ],
  sol: { SW3: ['enable', 'configure terminal', 'spanning-tree vlan 1 root primary', 'end'] }
}, {
  id: 'portsec', cat: 'אבטחה', lvl: 'בינוני', title: 'Port Security',
  intro: 'רק המחשב של PC1 מורשה בפורט f0/1. מחשב אחר שיתחבר שם יגרום לפורט להיסגר.',
  about: 'Port security זוכר את כתובות ה-MAC שמותרות בפורט. sticky לומד את ה-MAC הראשון לבד. violation shutdown סוגר את הפורט (err-disabled) אם מגיע MAC אחר.',
  build() { const { p1, p2, r } = topoLan(); cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;end'); hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254'); hostSet(p2, '192.168.1.11', '255.255.255.0', '192.168.1.254') },
  steps: [
    ['f0/1 ב-SW1 במצב access עם port-security', () => /interface (f0\/1|FastEthernet0\/1)\n(?: [^\n]*\n)*? switchport port-security\n/.test(cfgOf('SW1') + '\n') && swp('SW1', 0).mode == 'access', 'interface f0/1 ← switchport mode access ← switchport port-security'],
    ['מקסימום כתובת MAC אחת', () => /switchport port-security maximum 1/.test(cfgOf('SW1')) || /Maximum MAC Addresses\s*:\s*1/.test(outOf('SW1', 'show port-security interface f0/1')), 'switchport port-security maximum 1'],
    ['במקרה של הפרה: shutdown', () => /Violation Mode\s*:\s*Shutdown/i.test(outOf('SW1', 'show port-security interface f0/1')), 'switchport port-security violation shutdown'],
    ['לומד את ה-MAC לבד (sticky)', () => /port-security mac-address sticky/.test(cfgOf('SW1')), 'switchport port-security mac-address sticky'],
    ['PC1 עדיין מצליח לעשות ping לנתב', () => pingOk('PC1', '192.168.1.254'), ''],
  ],
  sol: { SW1: ['enable', 'configure terminal', 'interface f0/1', 'switchport mode access', 'switchport port-security', 'switchport port-security maximum 1', 'switchport port-security violation shutdown', 'switchport port-security mac-address sticky', 'end'] }
}, {
  id: 'ether', cat: 'סוויצ\'ים ו-VLAN', lvl: 'בינוני', title: 'EtherChannel עם LACP',
  intro: 'בין SW1 ל-SW2 יש שני כבלים. STP חוסם אחד מהם (כתום). מאחדים אותם ל-EtherChannel כדי שיעבדו יחד.',
  about: 'EtherChannel מאחד כמה כבלים לקישור לוגי אחד (Port-channel): יותר רוחב פס, ואם כבל אחד נופל השני ממשיך. LACP הוא הפרוטוקול הסטנדרטי: active בצד אחד לפחות.',
  build() {
    const s1 = lnew('sw', 'SW1', 330, 300), s2 = lnew('sw', 'SW2', 680, 300), a = lnew('pc', 'PC1', 330, 480), b = lnew('pc', 'PC2', 680, 480);
    connect(s1, s2); connect(s1, s2); connect(s1, a); connect(s2, b);
    hostSet(a, '192.168.1.11', '255.255.255.0'); hostSet(b, '192.168.1.12', '255.255.255.0')
  },
  steps: [
    ['ב-SW1: f0/1 ו-f0/2 ב-channel-group 1 mode active', () => [0, 1].every(p => swp('SW1', p).ch?.n == 1 && swp('SW1', p).ch?.mode == 'active'), 'interface range f0/1 - 2 ← channel-group 1 mode active'],
    ['ב-SW2: f0/1 ו-f0/2 ב-channel-group 1 (active או passive)', () => [0, 1].every(p => swp('SW2', p).ch?.n == 1 && /active|passive/.test(swp('SW2', p).ch?.mode || '')), 'interface range f0/1 - 2 ← channel-group 1 mode active'],
    ['שני הכבלים מאוגדים (Po1 עם SU)', () => { const L = sameLink('SW1', 'SW2'); return L.length == 2 && L.every(l => bundle(l)) }, 'show etherchannel summary: צריך לראות Po1(SU) ו-(P) ליד כל פורט'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), ''],
  ],
  sol: { SW1: ['enable', 'configure terminal', 'interface range f0/1 - 2', 'channel-group 1 mode active', 'end'], SW2: ['enable', 'configure terminal', 'interface range f0/1 - 2', 'channel-group 1 mode active', 'end'] }
}, {
  id: 'svi', cat: 'סוויצ\'ים ו-VLAN', lvl: 'מתחילים', title: 'כתובת ניהול לסוויץ\'',
  intro: 'נותנים לסוויץ\' כתובת IP כדי שאפשר יהיה להתחבר אליו מרחוק, גם מרשת אחרת.',
  about: 'סוויץ\' L2 לא צריך IP כדי להעביר מסגרות. כדי לנהל אותו מרחוק נותנים IP לממשק VLAN (SVI), ו-ip default-gateway כדי שיוכל לענות גם לרשתות אחרות.',
  build() { const { p1, r } = topoLan(); cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;end'); hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254') },
  steps: [
    ['interface vlan 1 עם 192.168.1.2/24 ופעיל', () => /interface Vlan1\n(?: [^\n]*\n)*? ip address 192\.168\.1\.2 255\.255\.255\.0/i.test(cfgOf('SW1') + '\n') && !/interface Vlan1\n(?: [^\n]*\n)*? shutdown\n/i.test(cfgOf('SW1') + '\n'), 'interface vlan 1 ← ip address 192.168.1.2 255.255.255.0 ← no shutdown'],
    ['שער ברירת מחדל לסוויץ\': 192.168.1.254', () => cfgHas('SW1', /^ip default-gateway 192\.168\.1\.254/m), 'ip default-gateway 192.168.1.254 (במצב config, לא בתוך הממשק)'],
    ['PC1 מצליח לעשות ping לסוויץ\'', () => pingOk('PC1', '192.168.1.2'), 'ping 192.168.1.2 מ-PC1'],
  ],
  sol: { SW1: ['enable', 'configure terminal', 'interface vlan 1', 'ip address 192.168.1.2 255.255.255.0', 'no shutdown', 'exit', 'ip default-gateway 192.168.1.254', 'end'] }
}, {
  id: 'l3sw', cat: 'סוויצ\'ים ו-VLAN', lvl: 'מתקדם', title: 'ניתוב בין VLANים בסוויץ\' L3',
  intro: 'סוויץ\' 3650 יכול לנתב בעצמו. ה-VLANים והפורטים מוכנים. מוסיפים ip routing וממשק VLAN לכל רשת.',
  about: 'בסוויץ\' L3 כל SVI (interface vlan) הוא שער של רשת. אחרי ip routing הסוויץ\' מנתב בין ה-VLANים בלי נתב חיצוני ובלי router-on-a-stick.',
  build() {
    const s = lnew3650('SW1', 500, 280), a = lnew('pc', 'PC1', 330, 460), b = lnew('pc', 'PC2', 670, 460);
    connect(s, a); connect(s, b);
    cfgRun(s, 'en;conf t;vlan 10;vlan 20;int f0/1;switchport mode access;switchport access vlan 10;int f0/2;switchport mode access;switchport access vlan 20;end');
    hostSet(a, '192.168.10.10', '255.255.255.0', '192.168.10.254'); hostSet(b, '192.168.20.10', '255.255.255.0', '192.168.20.254')
  },
  steps: [
    ['ניתוב מופעל בסוויץ\'', () => !!byName('SW1').l3, 'ip routing'],
    ['interface vlan 10 עם 192.168.10.254/24', () => byName('SW1').svi?.[10]?.ip == '192.168.10.254', 'interface vlan 10 ← ip address 192.168.10.254 255.255.255.0 ← no shutdown'],
    ['interface vlan 20 עם 192.168.20.254/24', () => byName('SW1').svi?.[20]?.ip == '192.168.20.254', 'interface vlan 20 ← ip address 192.168.20.254 255.255.255.0 ← no shutdown'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), 'show ip route בסוויץ\': שתי הרשתות צריכות להופיע כ-C'],
  ],
  sol: { SW1: ['enable', 'configure terminal', 'ip routing', 'interface vlan 10', 'ip address 192.168.10.254 255.255.255.0', 'no shutdown', 'interface vlan 20', 'ip address 192.168.20.254 255.255.255.0', 'no shutdown', 'end'] }
}, {
  id: 'default', cat: 'ניתוב', lvl: 'מתחילים', title: 'Default route לאינטרנט',
  intro: 'R1 מחובר לספק האינטרנט (ISP). במקום נתיב לכל רשת בעולם, מגדירים נתיב ברירת מחדל אחד.',
  about: 'ip route 0.0.0.0 0.0.0.0 פירושו "כל מה שאין לי נתיב מדויק אליו": שולחים אותו לספק. ב-show ip route הוא מופיע כ-S* ו-Gateway of last resort.',
  build() {
    const { p1, r } = topoLan(); ispRouter(820, 380, true); connect(r, byName('ISP'));
    cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;int g0/1;ip address 203.0.113.1 255.255.255.248;no shut;end');
    hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254')
  },
  steps: [
    ['ב-R1: נתיב ברירת מחדל ל-203.0.113.2', () => (byName('R1').routes || []).some(x => x.net == '0.0.0.0' && x.mask == '0.0.0.0'), 'ip route 0.0.0.0 0.0.0.0 203.0.113.2'],
    ['ב-show ip route מופיע Gateway of last resort', () => /Gateway of last resort is 203\.0\.113\.2/.test(outOf('R1', 'show ip route')), 'show ip route'],
    ['PC1 מצליח לעשות ping ל-8.8.8.8', () => pingOk('PC1', '8.8.8.8'), 'ping 8.8.8.8 מ-PC1'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'ip route 0.0.0.0 0.0.0.0 203.0.113.2', 'end'] }
}, {
  id: 'float', cat: 'ניתוב', lvl: 'בינוני', title: 'Floating static route (קו גיבוי)',
  intro: 'יש שני קישורים בין R1 ל-R2. הנתיב הראשי עובר בקישור העליון. מגדירים נתיב גיבוי שייכנס לפעולה רק אם הראשי נופל.',
  about: 'לכל נתיב יש AD (מרחק מנהלי). נתיב סטטי רגיל הוא AD 1. נתיב עם AD גבוה יותר (למשל 5) לא ייכנס לטבלה כל עוד הראשי קיים. זה נקרא floating route.',
  build() {
    const t = topoTwo(); connect(t.r1, t.r2);
    cfgRun(t.r1, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;int g0/1;ip address 10.0.0.1 255.255.255.252;no shut;int g0/2;ip address 10.0.1.1 255.255.255.252;no shut;end');
    cfgRun(t.r2, 'en;conf t;int g0/0;ip address 10.0.0.2 255.255.255.252;no shut;int g0/1;ip address 192.168.2.254 255.255.255.0;no shut;int g0/2;ip address 10.0.1.2 255.255.255.252;no shut;ip route 192.168.1.0 255.255.255.0 10.0.0.1;ip route 192.168.1.0 255.255.255.0 10.0.1.1 5;end');
    twoHosts(t.p1, t.p2)
  },
  steps: [
    ['ב-R1: נתיב ראשי ל-192.168.2.0/24 דרך 10.0.0.2', () => (byName('R1').routes || []).some(x => x.net == '192.168.2.0' && x.nh == '10.0.0.2' && !(x.ad > 1)), 'ip route 192.168.2.0 255.255.255.0 10.0.0.2'],
    ['ב-R1: נתיב גיבוי דרך 10.0.1.2 עם AD 5', () => (byName('R1').routes || []).some(x => x.net == '192.168.2.0' && x.nh == '10.0.1.2' && x.ad > 1), 'ip route 192.168.2.0 255.255.255.0 10.0.1.2 5'],
    ['כבו את g0/1 ב-R1 (shutdown), ו-PC1 עדיין מצליח לעשות ping ל-PC2', () => !!byName('R1').down?.[1] && pingOk('PC1', 'PC2'), 'interface g0/1 ← shutdown, ואז show ip route: עכשיו הנתיב דרך 10.0.1.2'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'ip route 192.168.2.0 255.255.255.0 10.0.0.2', 'ip route 192.168.2.0 255.255.255.0 10.0.1.2 5', 'interface g0/1', 'shutdown', 'end'] }
}, {
  id: 'ospf3', cat: 'OSPF', lvl: 'בינוני', title: 'OSPF עם router-id ו-passive-interface',
  intro: 'שני נתבים עם OSPF. נותנים לכל נתב router-id קבוע, ומונעים שליחת OSPF לכיוון המחשבים.',
  about: 'router-id הוא "השם" של הנתב ב-OSPF. passive-interface מכריז על הרשת אבל לא שולח hello בממשק הזה, כי אין שם נתבים (וזה גם יותר בטוח).',
  build() { const t = topoTwo(); twoIfs(t.r1, t.r2); twoHosts(t.p1, t.p2) },
  steps: [
    ['R1: router-id 1.1.1.1 ו-OSPF על שתי הרשתות', () => ridOf(byName('R1')) == '1.1.1.1' && (byName('R1').onets || []).length >= 2, 'router ospf 1 ← router-id 1.1.1.1 ← network 192.168.1.0 0.0.0.255 area 0 ← network 10.0.0.0 0.0.0.3 area 0'],
    ['R2: router-id 2.2.2.2 ו-OSPF על שתי הרשתות', () => ridOf(byName('R2')) == '2.2.2.2' && (byName('R2').onets || []).length >= 2, 'router ospf 1 ← router-id 2.2.2.2 ← network 10.0.0.0 0.0.0.3 area 0 ← network 192.168.2.0 0.0.0.255 area 0'],
    ['passive-interface על הממשק של ה-LAN בשני הנתבים', () => (byName('R1').passive || []).includes(0) && (byName('R2').passive || []).includes(1), 'ב-R1: passive-interface g0/0, וב-R2: passive-interface g0/1'],
    ['R1 רואה את 2.2.2.2 כשכן', () => /2\.2\.2\.2\s+\d+\s+FULL/.test(outOf('R1', 'show ip ospf neighbor')), 'show ip ospf neighbor'],
    ['PC1 מצליח לעשות ping ל-PC2', () => pingOk('PC1', 'PC2'), ''],
  ],
  sol: { R1: ['enable', 'configure terminal', 'router ospf 1', 'router-id 1.1.1.1', 'network 192.168.1.0 0.0.0.255 area 0', 'network 10.0.0.0 0.0.0.3 area 0', 'passive-interface g0/0', 'end'], R2: ['enable', 'configure terminal', 'router ospf 1', 'router-id 2.2.2.2', 'network 10.0.0.0 0.0.0.3 area 0', 'network 192.168.2.0 0.0.0.255 area 0', 'passive-interface g0/1', 'end'] }
}, {
  id: 'ospfdr', cat: 'OSPF', lvl: 'מתקדם', title: 'בחירת DR ו-BDR',
  intro: 'שלושה נתבים על אותו סוויץ\' עם OSPF. כרגע R3 הוא ה-DR (ה-router-id הכי גבוה). תדאגו ש-R1 יהיה DR ו-R2 יהיה BDR.',
  about: 'ברשת עם סוויץ\' (broadcast) OSPF בוחר DR ו-BDR כדי שלא כל נתב יחליף מידע עם כולם. מנצח מי שה-ip ospf priority שלו הכי גבוה (0 = לא משתתף). הבחירה לא משתנה לבד, צריך clear ip ospf process.',
  build() {
    const s = lnew('sw', 'SW1', 500, 400), r1 = lnew('rt', 'R1', 280, 240), r2 = lnew('rt', 'R2', 500, 200), r3 = lnew('rt', 'R3', 720, 240);
    [r1, r2, r3].forEach((r, i) => { connect(s, r); cfgRun(r, `en;conf t;int g0/0;ip address 10.1.1.${i + 1} 255.255.255.0;no shut;router ospf 1;router-id ${i + 1}.${i + 1}.${i + 1}.${i + 1};network 10.1.1.0 0.0.0.255 area 0;end`) })
  },
  steps: [
    ['R1: ip ospf priority 255 ב-g0/0', () => /ip ospf priority 255/.test(cfgOf('R1')), 'interface g0/0 ← ip ospf priority 255'],
    ['R2: ip ospf priority 100 ב-g0/0', () => /ip ospf priority 100/.test(cfgOf('R2')), 'interface g0/0 ← ip ospf priority 100'],
    ['R1 הוא DR', () => /State DR,/.test(outOf('R1', 'show ip ospf interface g0/0')), 'הבחירה קורה מחדש רק אחרי: clear ip ospf process (בכל הנתבים)'],
    ['R2 הוא BDR', () => /State BDR,/.test(outOf('R2', 'show ip ospf interface g0/0')), 'show ip ospf neighbor ב-R3: R1 צריך להיות FULL/DR ו-R2 FULL/BDR'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'interface g0/0', 'ip ospf priority 255', 'end', 'clear ip ospf process'], R2: ['enable', 'configure terminal', 'interface g0/0', 'ip ospf priority 100', 'end', 'clear ip ospf process'], R3: ['enable', 'clear ip ospf process'] }
}, {
  id: 'lo', cat: 'OSPF', lvl: 'בינוני', title: 'Loopback ו-OSPF',
  intro: 'נותנים ל-R1 ממשק loopback עם 1.1.1.1, ומכריזים עליו ב-OSPF כדי ש-R2 יוכל להגיע אליו.',
  about: 'loopback הוא ממשק וירטואלי שאף פעם לא נופל. משתמשים בו כ-router-id ולניהול. אם אין router-id מוגדר, OSPF בוחר את ה-loopback הכי גבוה.',
  build() {
    const r1 = lnew('rt', 'R1', 380, 380), r2 = lnew('rt', 'R2', 680, 380); connect(r1, r2);
    cfgRun(r1, 'en;conf t;int g0/0;ip address 10.0.0.1 255.255.255.252;no shut;router ospf 1;network 10.0.0.0 0.0.0.3 area 0;end');
    cfgRun(r2, 'en;conf t;int g0/0;ip address 10.0.0.2 255.255.255.252;no shut;router ospf 1;network 10.0.0.0 0.0.0.3 area 0;end')
  },
  steps: [
    ['ב-R1: interface loopback 0 עם 1.1.1.1/32', () => byName('R1').lo?.[0]?.ip == '1.1.1.1', 'interface loopback 0 ← ip address 1.1.1.1 255.255.255.255'],
    ['ה-loopback מוכרז ב-OSPF', () => (byName('R1').onets || []).some(n => n.ip == '1.1.1.1'), 'router ospf 1 ← network 1.1.1.1 0.0.0.0 area 0'],
    ['ה-router-id של R1 הוא 1.1.1.1', () => /ID 1\.1\.1\.1/.test(outOf('R1', 'show ip ospf')) || /Router ID 1\.1\.1\.1/.test(outOf('R1', 'show ip protocols')), 'ה-loopback נבחר כ-router-id. אם עדיין לא: clear ip ospf process'],
    ['R2 מצליח לעשות ping ל-1.1.1.1', () => /!!!/.test(outOf('R2', 'ping 1.1.1.1')), 'ב-R2: show ip route, צריך לראות O 1.1.1.1/32'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'interface loopback 0', 'ip address 1.1.1.1 255.255.255.255', 'router ospf 1', 'network 1.1.1.1 0.0.0.0 area 0', 'end', 'clear ip ospf process'] }
}, {
  id: 'nat', cat: 'שירותי IP', lvl: 'בינוני', title: 'NAT עם overload (PAT)',
  intro: 'למחשבים יש כתובות פרטיות (192.168.x.x), והאינטרנט לא יודע להחזיר אליהן תשובה. R1 יתרגם אותן לכתובת הציבורית שלו.',
  about: 'PAT (NAT overload) מאפשר לכל המחשבים לצאת לאינטרנט עם כתובת ציבורית אחת, עם מספר פורט שונה לכל חיבור. inside = הצד הפרטי, outside = הצד של האינטרנט.',
  build() {
    const { p1, p2, r } = topoLan(); ispRouter(820, 380, false); connect(r, byName('ISP'));
    cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;int g0/1;ip address 203.0.113.1 255.255.255.248;no shut;ip route 0.0.0.0 0.0.0.0 203.0.113.2;end');
    hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254'); hostSet(p2, '192.168.1.11', '255.255.255.0', '192.168.1.254')
  },
  steps: [
    ['g0/0 הוא inside ו-g0/1 הוא outside', () => /interface (g0\/0|GigabitEthernet0\/0)\n(?: [^\n]*\n)*? ip nat inside/.test(cfgOf('R1') + '\n') && /interface (g0\/1|GigabitEthernet0\/1)\n(?: [^\n]*\n)*? ip nat outside/.test(cfgOf('R1') + '\n'), 'interface g0/0 ← ip nat inside, ואז interface g0/1 ← ip nat outside'],
    ['ACL 1 שמתירה את 192.168.1.0/24', () => /access-list 1 permit 192\.168\.1\.0 0\.0\.0\.255/.test(cfgOf('R1')), 'access-list 1 permit 192.168.1.0 0.0.0.255'],
    ['NAT overload על הכתובת של g0/1', () => /ip nat inside source list 1 interface (g0\/1|GigabitEthernet0\/1) overload/.test(cfgOf('R1')), 'ip nat inside source list 1 interface g0/1 overload'],
    ['PC1 מצליח לעשות ping ל-8.8.8.8', () => pingOk('PC1', '8.8.8.8'), 'אחרי ה-ping: show ip nat translations ב-R1'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'interface g0/0', 'ip nat inside', 'interface g0/1', 'ip nat outside', 'exit', 'access-list 1 permit 192.168.1.0 0.0.0.255', 'ip nat inside source list 1 interface g0/1 overload', 'end'] }
}, {
  id: 'snat', cat: 'שירותי IP', lvl: 'בינוני', title: 'Static NAT לשרת',
  intro: 'שרת WEB ברשת הפרטית (192.168.1.100) צריך להיות זמין מהאינטרנט בכתובת הציבורית 203.0.113.5.',
  about: 'static NAT הוא תרגום קבוע אחד-לאחד: כתובת פרטית אחת תמיד מתורגמת לאותה כתובת ציבורית. כך אפשר להגיע לשרת מבחוץ.',
  build() {
    const s = lnew('sw', 'SW1', 300, 380), sv = lnew('sv', 'WEB', 120, 380), r = lnew('rt', 'R1', 520, 380); connect(sv, s); connect(s, r);
    ispRouter(800, 380, false); connect(r, byName('ISP'));
    cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;int g0/1;ip address 203.0.113.1 255.255.255.248;no shut;ip route 0.0.0.0 0.0.0.0 203.0.113.2;end');
    hostSet(sv, '192.168.1.100', '255.255.255.0', '192.168.1.254')
  },
  steps: [
    ['inside ו-outside על הממשקים הנכונים', () => /ip nat inside\n/.test(cfgOf('R1') + '\n') && /ip nat outside\n/.test(cfgOf('R1') + '\n'), 'interface g0/0 ← ip nat inside, interface g0/1 ← ip nat outside'],
    ['תרגום קבוע 192.168.1.100 ← 203.0.113.5', () => /ip nat inside source static 192\.168\.1\.100 203\.0\.113\.5/.test(cfgOf('R1')), 'ip nat inside source static 192.168.1.100 203.0.113.5'],
    ['ה-ISP מצליח לעשות ping ל-203.0.113.5', () => /!!!/.test(outOf('ISP', 'ping 203.0.113.5')), 'ב-ISP: ping 203.0.113.5. ב-R1: show ip nat translations'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'interface g0/0', 'ip nat inside', 'interface g0/1', 'ip nat outside', 'exit', 'ip nat inside source static 192.168.1.100 203.0.113.5', 'end'] }
}, {
  id: 'relay', cat: 'שירותי IP', lvl: 'מתקדם', title: 'DHCP relay (ip helper-address)',
  intro: 'שרת ה-DHCP נמצא ב-R2, ברשת אחרת. בקשת DHCP היא broadcast ולא עוברת נתב, אז R1 צריך להעביר אותה.',
  about: 'ip helper-address על הממשק שפונה למחשבים הופך את ה-broadcast של DHCP לחבילה רגילה (unicast) שנשלחת לשרת ה-DHCP ברשת אחרת.',
  build() {
    const s = lnew('sw', 'SW1', 300, 380), p1 = lnew('pc', 'PC1', 120, 300), p2 = lnew('pc', 'PC2', 120, 460), r1 = lnew('rt', 'R1', 520, 380), r2 = lnew('rt', 'R2', 780, 380);
    connect(p1, s); connect(p2, s); connect(s, r1); connect(r1, r2);
    cfgRun(r1, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;int g0/1;ip address 10.0.0.1 255.255.255.252;no shut;end');
    cfgRun(r2, 'en;conf t;int g0/0;ip address 10.0.0.2 255.255.255.252;no shut;ip route 192.168.1.0 255.255.255.0 10.0.0.1;ip dhcp excluded-address 192.168.1.250 192.168.1.254;ip dhcp pool LAN1;network 192.168.1.0 255.255.255.0;default-router 192.168.1.254;dns-server 8.8.8.8;end');
    [p1, p2].forEach(p => { p.dhcpOn = true; const f = iface(p, 0); f.ip = ''; f.mask = ''; p.gw = '' })
  },
  steps: [
    ['ב-R1: ip helper-address 10.0.0.2 על g0/0', () => /interface (g0\/0|GigabitEthernet0\/0)\n(?: [^\n]*\n)*? ip helper-address 10\.0\.0\.2/.test(cfgOf('R1') + '\n'), 'interface g0/0 ← ip helper-address 10.0.0.2'],
    ['PC1 ו-PC2 קיבלו כתובת מה-pool', () => ['PC1', 'PC2'].every(n => { const d = byName(n); if (!/^192\.168\.1\./.test(d.if[0]?.ip || '')) dhcpRetry(d); return /^192\.168\.1\.(\d+)$/.test(d.if[0]?.ip || '') && +d.if[0].ip.split('.')[3] < 250 }), 'בשורת הפקודה של כל מחשב: ipconfig /renew'],
    ['PC1 מצליח לעשות ping ל-10.0.0.2', () => pingOk('PC1', '10.0.0.2'), ''],
  ],
  sol: { R1: ['enable', 'configure terminal', 'interface g0/0', 'ip helper-address 10.0.0.2', 'end'], PC1: ['ipconfig /renew'], PC2: ['ipconfig /renew'] }
}, {
  id: 'ntp', cat: 'שירותי IP', lvl: 'מתחילים', title: 'NTP: שעון מסונכרן',
  intro: 'R2 יהיה שרת השעון של הרשת, ו-R1 יסתנכרן ממנו.',
  about: 'NTP מסנכרן את השעון של כל המכשירים. זה חשוב כדי שזמנים בלוגים (syslog) יתאימו בין מכשירים. ntp master הופך נתב לשרת שעון.',
  build() {
    const r1 = lnew('rt', 'R1', 380, 380), r2 = lnew('rt', 'R2', 680, 380); connect(r1, r2);
    cfgRun(r1, 'en;conf t;int g0/0;ip address 10.0.0.1 255.255.255.252;no shut;end'); cfgRun(r2, 'en;conf t;int g0/0;ip address 10.0.0.2 255.255.255.252;no shut;end')
  },
  steps: [
    ['R2 הוא שרת NTP', () => cfgHas('R2', /^ntp master/m), 'ב-R2: ntp master'],
    ['R1 משתמש ב-10.0.0.2 כשרת NTP', () => cfgHas('R1', /^ntp server 10\.0\.0\.2/m), 'ב-R1: ntp server 10.0.0.2'],
    ['R1 מסונכרן', () => /Clock is synchronized/i.test(outOf('R1', 'show ntp status')), 'show ntp status ב-R1'],
  ],
  sol: { R2: ['enable', 'configure terminal', 'ntp master', 'end'], R1: ['enable', 'configure terminal', 'ntp server 10.0.0.2', 'end'] }
}, {
  id: 'hsrp', cat: 'שירותי IP', lvl: 'מתקדם', title: 'HSRP: שער גיבוי',
  intro: 'לרשת יש שני נתבים: R1 (192.168.1.252) ו-R2 (192.168.1.253). המחשבים משתמשים בשער וירטואלי 192.168.1.254. אם R1 נופל, R2 לוקח את השער.',
  about: 'HSRP נותן לשני נתבים כתובת שער משותפת (וירטואלית). אחד Active ועונה, השני Standby. priority גבוה יותר + preempt קובעים מי יהיה Active.',
  build() {
    const s = lnew('sw', 'SW1', 500, 420), p1 = lnew('pc', 'PC1', 500, 580), r1 = lnew('rt', 'R1', 330, 250), r2 = lnew('rt', 'R2', 670, 250);
    connect(p1, s); connect(s, r1); connect(s, r2);
    cfgRun(r1, 'en;conf t;int g0/0;ip address 192.168.1.252 255.255.255.0;no shut;end'); cfgRun(r2, 'en;conf t;int g0/0;ip address 192.168.1.253 255.255.255.0;no shut;end');
    hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254')
  },
  steps: [
    ['בשני הנתבים: standby 1 ip 192.168.1.254 על g0/0', () => ['R1', 'R2'].every(n => /standby 1 ip 192\.168\.1\.254/.test(cfgOf(n))), 'interface g0/0 ← standby 1 ip 192.168.1.254'],
    ['R1: priority 110 ו-preempt', () => /standby 1 priority 110/.test(cfgOf('R1')) && /standby 1 preempt/.test(cfgOf('R1')), 'ב-R1: standby 1 priority 110 ← standby 1 preempt'],
    ['R1 הוא Active', () => / Active /.test(outOf('R1', 'show standby brief')) || (!!byName('R1').down?.[0] && /standby 1 priority 110/.test(cfgOf('R1')) && / Active /.test(outOf('R2', 'show standby brief'))), 'show standby brief'],
    ['כבו את g0/0 ב-R1, ו-PC1 עדיין מצליח לעשות ping ל-192.168.1.254', () => !!byName('R1').down?.[0] && pingOk('PC1', '192.168.1.254'), 'interface g0/0 ← shutdown ב-R1, ואז show standby brief ב-R2'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'interface g0/0', 'standby 1 ip 192.168.1.254', 'standby 1 priority 110', 'standby 1 preempt', 'end'], R2: ['enable', 'configure terminal', 'interface g0/0', 'standby 1 ip 192.168.1.254', 'end'], 'R1 (בסוף, לבדיקת הגיבוי)': ['configure terminal', 'interface g0/0', 'shutdown', 'end'] }
}, {
  id: 'acl', cat: 'אבטחה', lvl: 'בינוני', title: 'ACL רגילה (standard)',
  intro: 'PC2 לא מורשה להגיע לשרת. PC1 כן. כותבים ACL ושמים אותה קרוב ליעד.',
  about: 'standard ACL בודקת רק את כתובת המקור. הכללים נקראים מלמעלה למטה, ובסוף יש deny any נסתר, לכן צריך permit any. standard ACL שמים קרוב ליעד.',
  build() {
    const t = topoTwo(); twoIfs(t.r1, t.r2); twoHosts(t.p1, t.p2);
    t.p2.name = 'SERVER'; t.p2.t = 'sv'; hostSet(t.p2, '192.168.2.100', '255.255.255.0', '192.168.2.254');
    const p3 = lnew('pc', 'PC2', 90, 520); connect(p3, t.s1); hostSet(p3, '192.168.1.20', '255.255.255.0', '192.168.1.254');
    cfgRun(t.r1, 'en;conf t;ip route 192.168.2.0 255.255.255.0 10.0.0.2;end'); cfgRun(t.r2, 'en;conf t;ip route 192.168.1.0 255.255.255.0 10.0.0.1;end')
  },
  steps: [
    ['ב-R2: access-list 1 שחוסמת את 192.168.1.20 ומתירה את השאר', () => /access-list 1 deny (host )?192\.168\.1\.20/.test(cfgOf('R2')) && /access-list 1 permit any/.test(cfgOf('R2')), 'access-list 1 deny host 192.168.1.20 ← access-list 1 permit any'],
    ['ה-ACL על g0/1 של R2 ביציאה (out)', () => /interface (g0\/1|GigabitEthernet0\/1)\n(?: [^\n]*\n)*? ip access-group 1 out/.test(cfgOf('R2') + '\n'), 'interface g0/1 ← ip access-group 1 out'],
    ['PC1 מצליח לעשות ping לשרת', () => pingOk('PC1', '192.168.2.100'), 'אם גם PC1 נחסם: חסר permit any'],
    ['PC2 לא מצליח לעשות ping לשרת', () => !pingOk('PC2', '192.168.2.100'), 'show access-lists ב-R2: רואים כמה פעמים כל שורה נתפסה'],
  ],
  sol: { R2: ['enable', 'configure terminal', 'access-list 1 deny host 192.168.1.20', 'access-list 1 permit any', 'interface g0/1', 'ip access-group 1 out', 'end'] }
}, {
  id: 'aclx', cat: 'אבטחה', lvl: 'מתקדם', title: 'ACL מורחבת (extended) עם שם',
  intro: 'אף מחשב מהרשת של PC1 לא יכול לעשות ping לשרת, אבל כל שאר התעבורה מותרת. כותבים named extended ACL קרוב למקור.',
  about: 'extended ACL בודקת מקור, יעד ופרוטוקול (למשל icmp, tcp eq 80). לכן אפשר לחסום רק ping ולהשאיר את השאר. שמים אותה קרוב למקור, כדי שתעבורה חסומה לא תעבור ברשת בכלל.',
  build() {
    const t = topoTwo(); twoIfs(t.r1, t.r2); twoHosts(t.p1, t.p2);
    t.p2.name = 'SERVER'; t.p2.t = 'sv'; hostSet(t.p2, '192.168.2.100', '255.255.255.0', '192.168.2.254');
    cfgRun(t.r1, 'en;conf t;ip route 192.168.2.0 255.255.255.0 10.0.0.2;end'); cfgRun(t.r2, 'en;conf t;ip route 192.168.1.0 255.255.255.0 10.0.0.1;end')
  },
  steps: [
    ['ב-R1: ACL בשם NO-PING שחוסמת icmp מ-192.168.1.0/24 לשרת', () => /ip access-list extended NO-PING\n(?: [^\n]*\n)*? deny icmp 192\.168\.1\.0 0\.0\.0\.255 host 192\.168\.2\.100/.test(cfgOf('R1') + '\n'), 'ip access-list extended NO-PING ← deny icmp 192.168.1.0 0.0.0.255 host 192.168.2.100'],
    ['וגם permit ip any any', () => /ip access-list extended NO-PING\n(?: [^\n]*\n)*? permit ip any any/.test(cfgOf('R1') + '\n'), 'permit ip any any (אחרת הכל נחסם)'],
    ['ה-ACL על g0/0 של R1 בכניסה (in)', () => /interface (g0\/0|GigabitEthernet0\/0)\n(?: [^\n]*\n)*? ip access-group NO-PING in/.test(cfgOf('R1') + '\n'), 'interface g0/0 ← ip access-group NO-PING in'],
    ['PC1 לא מצליח לעשות ping לשרת', () => !pingOk('PC1', '192.168.2.100'), ''],
    ['PC1 עדיין מצליח לעשות ping ל-R2 (10.0.0.2)', () => pingOk('PC1', '10.0.0.2'), 'רק ה-ping לשרת אמור להיחסם'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'ip access-list extended NO-PING', 'deny icmp 192.168.1.0 0.0.0.255 host 192.168.2.100', 'permit ip any any', 'exit', 'interface g0/0', 'ip access-group NO-PING in', 'end'] }
}, {
  id: 'snoop', cat: 'אבטחה', lvl: 'מתקדם', title: 'DHCP Snooping',
  intro: 'מגנים מפני שרת DHCP מזויף: רק הפורט שמחובר לנתב (השרת האמיתי) מסומן כ-trusted.',
  about: 'DHCP snooping חוסם תשובות DHCP שמגיעות מפורטים לא מהימנים (untrusted). כך מחשב של תוקף לא יכול להתחזות לשרת DHCP ולשלוח שער מזויף.',
  build() {
    const { p1, p2, r } = topoLan(); cfgRun(r, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;ip dhcp excluded-address 192.168.1.250 192.168.1.254;ip dhcp pool LAN;network 192.168.1.0 255.255.255.0;default-router 192.168.1.254;end');
    [p1, p2].forEach(p => { p.dhcpOn = true; const f = iface(p, 0); f.ip = ''; f.mask = ''; p.gw = '' })
  },
  steps: [
    ['DHCP snooping מופעל ב-SW1 ל-VLAN 1', () => cfgHas('SW1', /^ip dhcp snooping$/m) && cfgHas('SW1', /^ip dhcp snooping vlan 1/m), 'ip dhcp snooping ← ip dhcp snooping vlan 1'],
    ['f0/3 (לכיוון הנתב) trusted', () => /interface (f0\/3|FastEthernet0\/3)\n(?: [^\n]*\n)*? ip dhcp snooping trust/.test(cfgOf('SW1') + '\n'), 'interface f0/3 ← ip dhcp snooping trust'],
    ['PC1 ו-PC2 עדיין מקבלים כתובת', () => ['PC1', 'PC2'].every(n => { const d = byName(n); if (!/^192\.168\.1\./.test(d.if[0]?.ip || '')) dhcpRetry(d); return /^192\.168\.1\.(\d+)$/.test(d.if[0]?.ip || '') && +d.if[0].ip.split('.')[3] < 250 }), 'אם לא: בדקו שה-trust על הפורט של הנתב, ואז ipconfig /renew'],
  ],
  sol: { SW1: ['enable', 'configure terminal', 'ip dhcp snooping', 'ip dhcp snooping vlan 1', 'no ip dhcp snooping information option', 'interface f0/3', 'ip dhcp snooping trust', 'end'], PC1: ['ipconfig /renew'], PC2: ['ipconfig /renew'] }
}, {
  id: 'ipv6', cat: 'IPv6', lvl: 'בינוני', title: 'IPv6 בין שני נתבים',
  intro: 'מגדירים IPv6 על הקישור בין R1 ל-R2, ונתיב סטטי IPv6 לרשת של PC2 (שכבר מוגדרת ב-R2).',
  about: 'כתובת IPv6 היא 128 ביט, למשל 2001:db8:1::1/64. כדי שנתב ינתב IPv6 צריך ipv6 unicast-routing. ipv6 route עובד כמו ip route.',
  build() {
    const r1 = lnew('rt', 'R1', 300, 380), r2 = lnew('rt', 'R2', 580, 380), p2 = lnew('pc', 'PC2', 840, 380); connect(r1, r2); connect(r2, p2);
    cfgRun(r2, 'en;conf t;int g0/1;ipv6 address 2001:db8:2::1/64;no shut;end');
    p2.ip6 = '2001:db8:2::10'; p2.gw6 = '2001:db8:2::1'
  },
  steps: [
    ['ipv6 unicast-routing בשני הנתבים', () => ['R1', 'R2'].every(n => cfgHas(n, /^ipv6 unicast-routing/m)), 'ipv6 unicast-routing'],
    ['R1 g0/0: 2001:db8:12::1/64, R2 g0/0: 2001:db8:12::2/64', () => /2001:db8:12::1\/64/i.test(cfgOf('R1')) && /2001:db8:12::2\/64/i.test(cfgOf('R2')), 'interface g0/0 ← ipv6 address 2001:db8:12::1/64 ← no shutdown'],
    ['R1 מצליח לעשות ping ל-2001:db8:12::2', () => /!!!/.test(outOf('R1', 'ping 2001:db8:12::2')), 'show ipv6 interface brief: הממשק צריך להיות up/up'],
    ['ב-R1: נתיב ל-2001:db8:2::/64 דרך 2001:db8:12::2', () => /ipv6 route 2001:db8:2::\/64 2001:db8:12::2/i.test(cfgOf('R1')), 'ipv6 route 2001:db8:2::/64 2001:db8:12::2'],
    ['R1 מצליח לעשות ping ל-PC2 (2001:db8:2::10)', () => /!!!/.test(outOf('R1', 'ping 2001:db8:2::10')), 'גם R2 צריך לדעת להחזיר תשובה: בדקו show ipv6 route בשניהם'],
  ],
  sol: { R1: ['enable', 'configure terminal', 'ipv6 unicast-routing', 'interface g0/0', 'ipv6 address 2001:db8:12::1/64', 'no shutdown', 'exit', 'ipv6 route 2001:db8:2::/64 2001:db8:12::2', 'end'], R2: ['enable', 'configure terminal', 'ipv6 unicast-routing', 'interface g0/0', 'ipv6 address 2001:db8:12::2/64', 'no shutdown', 'end'] }
});

/* ---------- IOS basics the exercises need ---------- */
CMDS.push(['service', 'password-encryption'], ['no', 'service', 'password-encryption'], ['no', 'banner', 'motd']);
for (let k = 1; k <= 12; k++) CMDS.push(['banner', 'motd', ...Array(k).fill('*')]);
/* layer of extra() - priority order: 90-layers.js */
function cmdBasicsMore(d, c, m, say, next) {
  if ((d.t != 'rt' && d.t != 'sw') || m.m != 'c') return next(d, c, m, say);
  let r;
  const ok = () => { save(); return true };
  if (/^service\s+password-encryption$/i.test(c)) { snap(); d.pwenc = true; return ok() }
  if (/^no\s+service\s+password-encryption$/i.test(c)) { snap(); delete d.pwenc; return ok() }
  if ((r = c.match(/^banner\s+motd\s+(\S)(.*)$/i))) {
    const dl = r[1], rest = r[2], end = rest.indexOf(dl);
    if (end < 0) { say('% Banner must end with the delimiter ' + dl); return true }
    snap(); d.motd = rest.slice(0, end); return ok()
  }
  if (/^no\s+banner\s+motd$/i.test(c)) { snap(); delete d.motd; return ok() }
  return next(d, c, m, say)
}

/* ---------- show port-security in the IOS format ---------- */
CMDS.push(['show', 'port-security', 'interface', '*'], ['show', 'port-security', 'address']);
const psAct = c => ({ shutdown: 'Shutdown', restrict: 'Restrict', protect: 'Protect' })[c.ps?.viol || 'shutdown'];
const psFoot = ['Total Addresses in System (excluding one mac per port)     : 0', 'Max Addresses limit in System (excluding one mac per port) : 1024'];
function swPortOf(name) {
  const m = String(name || '').match(/^(?:f\w*|fa\w*)\s*0\/(\d+)$/i);
  return m ? +m[1] - 1 : null
}
/* layer of extra() - priority order: 90-layers.js */
function cmdPortSecShow(d, c, m, say, next) {
  if (d.t != 'sw' || (m.m != '#' && m.m != '>')) return next(d, c, m, say);
  let r;
  const ports = Object.entries(d.sw || {}).filter(([, x]) => x.ps).map(([p, x]) => [+p, x]).sort((a, b) => a[0] - b[0]);
  if (/^sh\w*\s+port-sec\w*$/i.test(c)) {
    say(['Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action', '                (Count)       (Count)          (Count)', '---------------------------------------------------------------------------',
      ...ports.map(([p, x]) => ('Fa0/' + (p + 1)).padStart(11) + String(x.ps.max ?? 1).padStart(15) + String(psFixed(d, p).length + psLearned(d, p).length).padStart(13) + String(x.ps.count || 0).padStart(19) + psAct(x).padStart(17)),
      '---------------------------------------------------------------------------', ...psFoot].join('\n'));
    return true
  }
  if (/^sh\w*\s+port-sec\w*\s+add\w*$/i.test(c)) {
    const rows = [];
    ports.forEach(([p, x]) => [...psFixed(d, p).map(mac => [mac, xcHas(d, 'interface ' + pname(d, p), 'switchport port-security mac-address sticky ' + mac) ? 'SecureSticky' : 'SecureConfigured']), ...psLearned(d, p).map(mac => [mac, x.sticky ? 'SecureSticky' : 'SecureDynamic'])].forEach(([mac, ty]) => rows.push(String(x.vlan || 1).padStart(4) + '    ' + mac.padEnd(18) + ty.padEnd(30) + ('Fa0/' + (p + 1)).padEnd(8) + '    -')));
    say(['               Secure Mac Address Table', '-----------------------------------------------------------------------------', 'Vlan    Mac Address       Type                          Ports   Remaining Age', '                                                                   (mins)', '----    -----------       ----                          -----   -------------', ...rows, '-----------------------------------------------------------------------------', ...psFoot].join('\n'));
    return true
  }
  if ((r = c.match(/^sh\w*\s+port-sec\w*\s+int\w*\s+(.+)$/i))) {
    const p = swPortOf(r[1].replace(/\s+/g, ''));
    if (p == null || p >= 24) { say('% Invalid input detected at \'^\' marker.'); return true }
    const x = d.sw?.[p] || {}, on = !!x.ps, fx = psFixed(d, p), stk = fx.filter(a => xcHas(d, 'interface ' + pname(d, p), 'switchport port-security mac-address sticky ' + a)).length, ln = x.ps ? psLearned(d, p) : [], macs = x.ps ? [...fx, ...ln] : [];
    say(['Port Security              : ' + (on ? 'Enabled' : 'Disabled'), 'Port Status                : ' + (!on ? 'Secure-down' : x.off && x.err ? 'Secure-shutdown' : linked(d, p) ? 'Secure-up' : 'Secure-down'),
      'Violation Mode             : ' + psAct(x), 'Aging Time                 : 0 mins', 'Aging Type                 : Absolute', 'SecureStatic Address Aging : Disabled',
      'Maximum MAC Addresses      : ' + (x.ps?.max ?? 1), 'Total MAC Addresses        : ' + macs.length, 'Configured MAC Addresses   : ' + (fx.length - stk), 'Sticky MAC Addresses       : ' + (stk + (x.sticky ? ln.length : 0)),
      'Last Source Address:Vlan   : ' + (ln.length ? ln.at(-1) + ':' + (x.vlan || 1) : '0000.0000.0000:0'), 'Security Violation Count   : ' + (x.ps?.count || 0)].join('\n'));
    return true
  }
  return next(d, c, m, say)
}

/* ---------- the exercise network goes where the task card does not cover it ---------- */
function taskFit() {
  if (!S.d.length || typeof svg == 'undefined') return;
  const sr = svg.getBoundingClientRect(), pal = document.getElementById('palette'), pr = pal && pal.offsetParent ? pal.getBoundingClientRect() : null;
  const card = Math.min(330, innerWidth * .4) + 12;
  const L = card + 80, R = (pr && pr.left > sr.left ? pr.left - sr.left : sr.width) - 80, // the card is at the canvas's left edge; the device bar is on the right only in Hebrew (RTL)
    T = 110, B = Math.max(T + 200, sr.height - 90);
  const xs = S.d.map(d => d.x), ys = S.d.map(d => d.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const kx = x1 > x0 ? Math.min(1, (R - L) / (x1 - x0)) : 1, ky = y1 > y0 ? Math.min(1, (B - T) / (y1 - y0)) : 1;
  const ox = L + Math.max(0, (R - L - (x1 - x0) * kx) / 2), oy = T + Math.max(0, (B - T - (y1 - y0) * ky) / 2);
  S.d.forEach(d => { d.x = Math.round(ox + (d.x - x0) * kx); d.y = Math.round(oy + (d.y - y0) * ky) });
  S.view = { x: 0, y: 0, z: 1 }
}
const taskOpen50 = taskOpen;
taskOpen = function (kind, id) {
  const r = taskOpen50.apply(this, arguments);
  if (S.task && S.task.kind == kind && S.task.id == id) { taskFit(); save(); draw() }
  return r
};
