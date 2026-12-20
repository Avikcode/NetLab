/* ===== more faults for "מצא את התקלה" =====
 * New faults on the same two-router network, some of them on an OSPF version of it (f.ospf),
 * and a hard mode with two faults at once (k = 'a+b', f.combo; not counted in the progress).
 * Every fault has cure: [[device, commands | {field: value}]] - what fixes it (tests/faults.py checks each one:
 * PC1 → PC2 fails with the fault, and works after the cure). */
const FAULT_CURE = {
  shut: [['R1', 'en;conf t;int g0/0;no shutdown;end']],
  gw: [['PC1', { gw: '192.168.1.254' }]],
  mask: [['PC2', { mask: '255.255.255.0' }]],
  route: [['R2', 'en;conf t;ip route 192.168.1.0 255.255.255.0 10.0.0.1;end']],
  nh: [['R1', 'en;conf t;no ip route 192.168.2.0 255.255.255.0 10.0.0.3;ip route 192.168.2.0 255.255.255.0 10.0.0.2;end']],
  vlan: [['SW1', 'en;conf t;int f0/1;switchport access vlan 1;end']],
  ip: [['R2', 'en;conf t;int g0/1;ip address 192.168.2.254 255.255.255.0;end']],
  acl: [['R2', 'en;conf t;int g0/0;no ip access-group 10 in;end']],
};
FAULTS.forEach(f => { f.cure = f.cure || FAULT_CURE[f.k] });
FAULTS.push(
  { k: 'speed', apply: t => { cfgRun(t.r1, 'en;conf t;int g0/1;speed 100;end'); cfgRun(t.r2, 'en;conf t;int g0/0;speed 1000;end') }, cure: [['R2', 'en;conf t;int g0/0;speed 100;end']],
    h: ['כל ההגדרות של IP והניתוב נכונות, אבל הקישור בין R1 ל-R2 לא עולה.', 'השוו show interfaces בשני הצדדים של הכבל בין הנתבים: מה המהירות (speed) בכל צד?'],
    fix: 'בשני הצדדים של הכבל בין R1 ל-R2 הוגדרו מהירויות שונות (speed 100 מול speed 1000), ולכן הקישור down/down. התיקון: אותה מהירות בשני הצדדים, או no speed (auto) בצד אחד לפחות.' },
  { k: 'dupip', apply: t => { iface(t.p2, 0).ip = '192.168.2.254' }, cure: [['PC2', { ip: '192.168.2.10' }]],
    h: ['הבעיה בכתובות ברשת של PC2.', 'השוו את הכתובת של PC2 (ipconfig) לכתובות של R2 (show ip interface brief).'],
    fix: 'ל-PC2 הייתה אותה כתובת כמו השער שלו, 192.168.2.254 (כתובת כפולה). התיקון: לתת ל-PC2 כתובת אחרת, למשל 192.168.2.10.' },
  { k: 'icmp', apply: t => cfgRun(t.r1, 'en;conf t;access-list 110 deny icmp any any;access-list 110 permit ip any any;int g0/1;ip access-group 110 out;end'), cure: [['R1', 'en;conf t;int g0/1;no ip access-group 110 out;end']],
    h: ['הכתובות והנתיבים נכונים, אבל משהו חוסם דווקא את ה-ping.', 'בדקו ב-R1: show access-lists ו-show ip interface g0/1. איזה ACL יושב על הממשק ובאיזה כיוון?'],
    fix: 'ב-R1 היה ACL 110 שחוסם icmp (ping), על g0/1 בכיוון out. התיקון: interface g0/1 ← no ip access-group 110 out' },
  { k: 'rmask', apply: t => cfgRun(t.r1, 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.128;end'), cure: [['R1', 'en;conf t;int g0/0;ip address 192.168.1.254 255.255.255.0;end']],
    h: ['הבעיה בממשק של R1 שפונה ל-PC1.', 'השוו את המסכה של g0/0 ב-R1 (show running-config interface g0/0) למסכה של PC1.'],
    fix: 'ל-g0/0 ב-R1 הייתה מסכה /25 (255.255.255.128), אז הנתב חושב ש-PC1 (192.168.1.10) לא ברשת שלו ולא יודע להחזיר אליו תשובה. התיקון: ip address 192.168.1.254 255.255.255.0' },
  { k: 'o-area', ospf: true, apply: t => cfgRun(t.r2, 'en;conf t;router ospf 1;no network 10.0.0.0 0.0.0.3 area 0;network 10.0.0.0 0.0.0.3 area 1;end'), cure: [['R2', 'en;conf t;router ospf 1;no network 10.0.0.0 0.0.0.3 area 1;network 10.0.0.0 0.0.0.3 area 0;end']],
    h: ['הנתבים מריצים OSPF, אבל הם לא הופכים לשכנים.', 'השוו show ip protocols (או show run | section ospf) בשני הנתבים: באיזה area כל אחד שם את הקישור 10.0.0.0/30?'],
    fix: 'ב-R2 הקישור לרשת 10.0.0.0/30 היה ב-area 1, וב-R1 ב-area 0. שכני OSPF חייבים להיות באותו area. התיקון ב-R2: router ospf 1 ← no network 10.0.0.0 0.0.0.3 area 1 ← network 10.0.0.0 0.0.0.3 area 0' },
  { k: 'o-hello', ospf: true, apply: t => cfgRun(t.r1, 'en;conf t;int g0/1;ip ospf hello-interval 5;end'), cure: [['R1', 'en;conf t;int g0/1;no ip ospf hello-interval;end']],
    h: ['הנתבים מריצים OSPF באותו area, אבל אין שכנות.', 'השוו show ip ospf interface g0/1 ב-R1 מול show ip ospf interface g0/0 ב-R2: ה-Hello וה-Dead timers.'],
    fix: 'ב-R1 הוגדר ip ospf hello-interval 5 על g0/1, וב-R2 ה-hello הוא 10. הטיימרים חייבים להתאים. התיקון: interface g0/1 ← no ip ospf hello-interval' },
  { k: 'o-pass', ospf: true, apply: t => cfgRun(t.r1, 'en;conf t;router ospf 1;passive-interface g0/1;end'), cure: [['R1', 'en;conf t;router ospf 1;no passive-interface g0/1;end']],
    h: ['ב-R1 ה-OSPF מוגדר עם כל הרשתות, אבל אין שכן.', 'בדקו ב-R1: show ip protocols. האם יש ממשק שמופיע כ-Passive Interface?'],
    fix: 'ב-R1 הממשק g0/1 (הקישור ל-R2) הוגדר passive-interface, אז הוא לא שולח Hello ואין שכנות. passive שמים רק בממשקים של המחשבים. התיקון: router ospf 1 ← no passive-interface g0/1' },
  { k: 'o-net', ospf: true, apply: t => cfgRun(t.r2, 'en;conf t;router ospf 1;no network 192.168.2.0 0.0.0.255 area 0;end'), cure: [['R2', 'en;conf t;router ospf 1;network 192.168.2.0 0.0.0.255 area 0;end']],
    h: ['השכנות בין R1 ל-R2 תקינה (FULL), אבל R1 לא מכיר רשת אחת.', 'בדקו show ip route ב-R1: איזו רשת חסרה? ואז show run | section ospf ב-R2.'],
    fix: 'ב-R2 חסרה הפקודה network לרשת של PC2, אז R2 לא פרסם אותה ב-OSPF. התיקון ב-R2: router ospf 1 ← network 192.168.2.0 0.0.0.255 area 0' },
);
const FAULTS1 = () => FAULTS.filter(f => !f.combo);

/* build: the OSPF version of the network for f.ospf, both faults for a combo */
const buildTrouble57 = buildTrouble;
buildTrouble = function (fk) {
  const ks = String(fk).split('+'), fs = ks.map(k => FAULTS.find(f => f.k == k)).filter(Boolean);
  if (!fs.some(f => f.ospf)) {
    if (ks.length == 1) return buildTrouble57(fk);
    const t = topoTwo(); twoIfs(t.r1, t.r2); twoHosts(t.p1, t.p2);
    cfgRun(t.r1, 'en;conf t;ip route 192.168.2.0 255.255.255.0 10.0.0.2;end');
    cfgRun(t.r2, 'en;conf t;ip route 192.168.1.0 255.255.255.0 10.0.0.1;end');
    fs.forEach(f => f.apply(t));
    return
  }
  const t = topoTwo(); twoIfs(t.r1, t.r2); twoHosts(t.p1, t.p2);
  cfgRun(t.r1, 'en;conf t;router ospf 1;network 192.168.1.0 0.0.0.255 area 0;network 10.0.0.0 0.0.0.3 area 0;end');
  cfgRun(t.r2, 'en;conf t;router ospf 1;network 10.0.0.0 0.0.0.3 area 0;network 192.168.2.0 0.0.0.255 area 0;end');
  fs.forEach(f => f.apply(t))
};

/* hard mode: two different faults of the same family (static / OSPF) */
const FAULT_CLASH = [['route', 'nh'], ['o-area', 'o-hello'], ['o-area', 'o-pass'], ['o-hello', 'o-pass'], ['gw', 'dupip'], ['mask', 'dupip'], ['ip', 'dupip']];
function faultCombo() {
  const base = FAULTS1(), a = base[Math.floor(Math.random() * base.length)];
  const pool = base.filter(b => b.k != a.k && !!b.ospf == !!a.ospf && !FAULT_CLASH.some(([x, y]) => x == a.k && y == b.k || x == b.k && y == a.k));
  return comboMake(a.k + '+' + pool[Math.floor(Math.random() * pool.length)].k)
}
/* the combined fault entry (also re-made after a reload, when S.task.id is 'a+b') */
function comboMake(k) {
  if (FAULTS.some(f => f.k == k)) return k;
  const [a, b] = k.split('+').map(x => FAULTS.find(f => f.k == x));
  if (!a || !b) return null;
  FAULTS.push({ k, combo: true, ospf: a.ospf, apply: () => {}, cure: a.cure.concat(b.cure),
    h: [a.h[0], b.h[0], a.h[1], b.h[1]].map((x, i) => (i % 2 ? 'תקלה 2: ' : 'תקלה 1: ') + x),
    fix: 'היו כאן שתי תקלות. 1) ' + a.fix + ' 2) ' + b.fix });
  return k
}

/* the task card says "two faults" in hard mode */
const taskUI57 = taskUI;
taskUI = function () {
  if (S.task?.kind == 'tr' && String(S.task.id).includes('+') && !comboMake(S.task.id)) delete S.task;
  taskUI57.apply(this, arguments);
  const t = S.task, ti = document.querySelector('#task .ti');
  if (t?.kind == 'tr' && String(t.id).includes('+') && ti) ti.textContent = 'מצב קשה: הרשת עבדה, ומישהו שינה בה שני דברים. PC1 כבר לא מצליח לעשות ping ל-PC2. מצאו ותקנו את שתי התקלות.'
};

/* a "two faults" button next to "תן לי תקלה" */
const learnOpen57 = learnOpen;
learnOpen = function (tab) {
  if (arranging || document.getElementById('learnbox')) return;
  learnOpen57(tab);
  const go = document.getElementById('trgo');
  if (!go || document.getElementById('trgo2')) return;
  go.insertAdjacentHTML('afterend', ' <button id="trgo2" class="big">שתי תקלות (קשה)</button>');
  document.getElementById('trgo2').onclick = () => { document.getElementById('learnbox')?.remove(); taskOpen('tr', faultCombo()) }
};

/* ---------- commands the fixes need (were missing in the engine) ----------
   no ip access-group N in|out (interface) and no network X W area A (router ospf) - layer of extra(): 90-layers.js */
CMDS.push(['no', 'ip', 'access-group', '*', '*'], ['no', 'ip', 'access-group', '*'], ['no', 'network', '*', '*', 'area', '*']);
function cmdNoFixes(d, c, m, say, next) {
  if (m.ask || (d.t != 'rt' && d.t != 'sw')) return next(d, c, m, say);
  const t = c.trim().replace(/\s+/g, ' ');
  let r;
  if (m.m == 'i' && (r = t.match(/^no ip access-group (\S+)(?: (in|out))?$/i))) {
    const dirs = r[2] ? [r[2].toLowerCase()] : ['in', 'out'], ps = m.range || [m.p];
    snap();
    ps.forEach(p => dirs.forEach(k => {
      const v = d.acg?.[p + k];
      if (v != null && (v == r[1] || (aclNm(d)[v] || '') == r[1])) delete d.acg[p + k]
    }));
    save(); draw();
    return true
  }
  if (m.m == 'r' && (m.proto || 'ospf') == 'ospf' && (r = t.match(/^no network (\S+) (\S+) area (\S+)$/i))) {
    if (num(r[1]) == null || num(r[2]) == null) return say("% Invalid input detected at '^' marker."), true;
    const i = (d.onets || []).findIndex(n => n.ip == r[1] && n.w == num(r[2]) && String(n.area) == r[3]);
    if (i < 0) return say('% Network not configured'), true;
    snap();
    d.onets.splice(i, 1);
    save(); draw();
    return true
  }
  return next(d, c, m, say)
}
