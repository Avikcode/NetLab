/* ping hints and lab check */
const hasIp = (x, ip) => [...x.if, ...(x.sub || []), ...Object.values(x.svi || {})].some(f => f && f.ip == ip);

/* a router sub-interface of the native VLAN without "native": the switch sends that VLAN untagged, and the router drops it */
const noNative = () => S.l.flatMap(l => [[l.a, l.ap, l.b, l.bp], [l.b, l.bp, l.a, l.ap]]).flatMap(([a, p, b, q]) => {
  const r = dev(a), c = dev(b)?.sw?.[q];
  if (r?.t != 'rt' || c?.mode != 'trunk') return [];
  return (r.sub || []).filter(s => s.p == p && s.ip && !s.nat && s.v == (c.native || 1)).map(s => 'בנתב ' + r.name + ', בתת-הממשק ' + pname(r, p) + '.' + (s.n ?? s.v) + ', חסרה המילה native. הסוויץ\' שולח את VLAN ' + s.v + ' בלי תג, ולכן כותבים: encapsulation dot1q ' + s.v + ' native')
});

function hint(d, dst) {
  const my = ips(d);
  if (!my.length) return 'למכשיר אין כתובת IP פעילה: בדקו שהכבל מחובר ושהפורט לא כבוי';
  const dn = S.d.find(x => x.t == 'rt' && Object.keys(x.down || {}).some(p => x.if[+p]?.ip && linked(x, +p)));
  if (dn) return 'בנתב ' + dn.name + ' יש פורט עם IP שכבוי. הריצו בו no shutdown';
  const dd = S.d.find(x => hasIp(x, dst));
  if (!dd) return 'אין התקן עם הכתובת ' + dst;
  if (!my.some(f => same(f.ip, dst, f.mask)) && d.t != 'rt') {
    if (!d.gw) return 'היעד ברשת אחרת ולא הוגדר Default Gateway';
    if (!my.some(f => same(f.ip, d.gw, f.mask))) return 'ה-gateway לא באותה רשת של המכשיר';
    if (!S.d.some(x => hasIp(x, d.gw))) return 'אין התקן עם כתובת ה-gateway ' + d.gw
  }
  if (dd.t != 'rt' && !dd.gw && !ips(dd).some(f => same(f.ip, my[0].ip, f.mask))) return 'ליעד (' + dd.name + ') אין Default Gateway, ולכן התשובה לא חוזרת';
  const nn = noNative()[0];
  if (nn) return nn;
  return 'בדקו מסכות ו-VLAN, נתיבים בנתבים (show ip route), ו-ACL/NAT'
}
/* layer of run() - priority order: 90-layers.js */
function runPingHints(d, line, next) {
  next(d, line);
  const r = /^ping\s+(?:-t\s+)?(\S+?)(?:\s+-t)?$/i.exec(line.trim());
  if (!r || r[1].includes(':') || (modes[d.id] || {}).ask) return;
  const ip = resolve(d, r[1]) || r[1];
  if (num(ip) != null && !ping(d, ip)) out(d, 'רמז: ' + hint(d, ip) + '\n')
}

function audit() {
  const o = noNative();
  S.d.forEach(d => {
    const lk = [...Array(ports(d)).keys()].filter(p => linked(d, p));
    if (!lk.length) return o.push(d.name + ': לא מחובר לשום דבר');
    if (d.t == 'rt') lk.forEach(p => {
      /* no IP is fine on a router-on-a-stick port (IPs on subinterfaces) and on a port that was shut on purpose */
      if (!d.if[p]?.ip) { if (!(d.sub || []).some(x => x.p === p && x.ip) && !d.down?.[p]) o.push(d.name + ' ' + pname(d, p) + ': מחובר בכבל אבל אין IP') }
      else if (d.down?.[p]) o.push(d.name + ' ' + pname(d, p) + ': כבוי, צריך no shutdown')
    });
    if (d.t == 'rt' || d.l3) (d.routes || []).forEach(r => {
      if (r.nh && ips(d).some(f => f.ip == r.nh)) o.push(d.name + ': הנתיב ל-' + r.net + ' מצביע על ' + r.nh + ', שזו כתובת של ' + d.name + ' עצמו. ה-next hop צריך להיות הכתובת של הנתב השכן')
    });
    if (d.t == 'pc' || d.t == 'sv') {
      const f = d.if[0];
      if (!f?.ip) o.push(d.name + ': אין כתובת IP');
      else if (!d.gw) o.push(d.name + ': אין Default Gateway (נדרש רק אם מתקשרים עם רשת אחרת)');
      else if (!same(f.ip, d.gw, f.mask)) o.push(d.name + ': ה-gateway לא באותה רשת');
      else if (!S.d.some(x => x != d && hasIp(x, d.gw))) o.push(d.name + ': אין התקן עם כתובת ה-gateway ' + d.gw);
      if (dup(d)) o.push(d.name + ': כתובת IP כפולה')
    }
  });
  return o.length ? o : ['לא נמצאו בעיות']
}
$('#reset').insertAdjacentHTML('beforebegin', '<button id="audit">בדיקת מעבדה</button>');
$('#audit').onclick = () => {
  /* a window of its own: the device panel is hidden when no device is selected, so a result there was never seen */
  const m = sharedBox('בדיקת מעבדה', '<div class="shsec" id="auditres">' + (S.d.length ? audit() : ['המעבדה ריקה. הוסיפו מכשירים ואז בדקו שוב.']).map(x => '<div>• ' + esc(x) + '</div>').join('') + '</div>');
  m.querySelector('.shx').focus()
};
