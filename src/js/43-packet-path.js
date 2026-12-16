/* The real path of a packet, hop by hop (used by the simulation and by quick ping).
   A packet travels network by network: inside a network it goes through switches in a frame
   (MAC source -> MAC destination); at each router the frame is opened and a new one is built
   for the next network: new MACs, TTL - 1, the IP addresses stay the same. */
const SEGC = ['#f0b429', '#4cc9f0', '#c77dff', '#ff7b54', '#80ed99', '#f72585'];

/* the L3 devices the packet visits (src, routers..., dest), from route() */
function l3Chain(a, ip) {
  const oT = TRON;
  TRON = [];
  let t = null, hops = [];
  try { t = route(a, ip) } finally { hops = TRON || []; TRON = oT }
  const ch = [{ d: a, inP: null }];
  hops.forEach(([d, p]) => { if (ch.at(-1).d !== d) ch.push({ d, inP: p }) });
  if (t && ch.at(-1).d !== t) ch.push({ d: t, inP: null });
  return { t, ch }
}
/* the two interfaces (one on each device) that share a network */
function pairIf(X, Y, inP, ip) {
  const A = ips(X), B = ips(Y), pref = f => (inP != null && f.p === inP ? 2 : 0) + (ip && f.ip == ip ? 1 : 0);
  let best = null, sc = -1;
  B.forEach(fy => A.forEach(fx => {
    if (same(fx.ip, fy.ip, fx.mask) && same(fx.ip, fy.ip, fy.mask) && pref(fy) > sc) { best = [fx, fy]; sc = pref(fy) }
  }));
  return best || [A[0], B[0]]
}
/* the cables between two L3 devices: only switches in between */
function hopCables(x, y) {
  const q = [[x]], seen = new Set([x]);
  while (q.length) {
    const p = q.shift(), u = p.at(-1);
    if (u == y) return p;
    if (u != x && dev(u)?.t != 'sw') continue;
    S.l.forEach(l => {
      const v = l.a == u ? l.b : l.b == u ? l.a : null;
      if (v != null && !seen.has(v) && (v == y || dev(v)?.t == 'sw')) { seen.add(v); q.push([...p, v]) }
    })
  }
  return path_(x, y)
}
const subVlan = (d, f) => f && typeof f.p == 'string' && /^v\d/.test(f.p) ? +f.p.slice(1) : f && (d.sub || []).find(s => s.p === f.p && s.ip === f.ip)?.v;
function hostVlan(d) {
  if (d.t != 'pc' && d.t != 'sv') return null;
  const l = S.l.find(l => l.a == d.id || l.b == d.id);
  if (!l) return null;
  const [s, p] = l.a == d.id ? [dev(l.b), l.bp] : [dev(l.a), l.ap];
  return s?.t == 'sw' ? s.sw?.[p]?.vlan || 1 : null
}
const trunkLink = (u, w) => S.l.some(l => (l.a == u && l.b == w || l.a == w && l.b == u) && [[l.a, l.ap], [l.b, l.bp]].some(([i, p]) => dev(i)?.t == 'sw' && dev(i).sw?.[p]?.mode == 'trunk'));

/* the whole trip from a to ip: segments (one per network) */
function pktPlan(a, ip, srcIp) {
  const { t, ch } = l3Chain(a, ip), segs = [];
  let ttl = a.t == 'rt' || a.l3 ? 255 : 128;
  for (let i = 0; i < ch.length - 1; i++) {
    const X = ch[i].d, Y = ch[i + 1].d, last = i == ch.length - 2 && Y === t, [fx, fy] = pairIf(X, Y, ch[i + 1].inP, last ? ip : null);
    if (!fx || !fy) break;
    const vlan = subVlan(X, fx) ?? subVlan(Y, fy) ?? hostVlan(X) ?? hostVlan(Y);
    segs.push({ X, Y, fx, fy, l2: hopCables(X.id, Y.id), smac: macOf(X, fx.p), dmac: macOf(Y, fy.p), sip: srcIp, dip: ip, ttl, vlan, c: SEGC[i % SEGC.length] });
    ttl--
  }
  return { ok: !!t, t, segs, last: ch.at(-1).d }
}
const ifTxt = (d, f) => d.t == 'pc' || d.t == 'sv' ? 'FastEthernet0' : ifName(d, f);
function routerNote(s, n) {
  const R = s.Y, br = R.t == 'rt' || R.l3 ? bestRoute(R, n.dip) : null;
  return R.name + ': קיבל את המסגרת ב-' + ifTxt(R, s.fy) + ' והסיר את כותרת ה-Ethernet (ה-MAC). ' +
    (br ? 'בטבלת הניתוב: ' + br.net + '/' + maskLen(br.mask) + ' → יוצא מ-' + ifTxt(R, n.fx) : 'הרשת של היעד מחוברת ישירות ל-' + ifTxt(R, n.fx)) +
    '. בונה מסגרת חדשה: MAC מקור ' + n.smac + ', MAC יעד ' + n.dmac + ', TTL ' + s.ttl + '→' + n.ttl + '. כתובות ה-IP לא משתנות.'
}
const frameTxt = s => 'IP ' + s.sip + ' → ' + s.dip + ' | MAC ' + s.smac + ' → ' + s.dmac + ' | TTL ' + s.ttl;

/* simulation events for one direction */
function planEvents(plan, kind) {
  const ev = [];
  plan.segs.forEach((s, i) => {
    for (let j = 0; j < s.l2.length - 1; j++) {
      const tag = s.vlan && trunkLink(s.l2[j], s.l2[j + 1]) ? s.vlan : null;
      ev.push({ a: s.l2[j], b: s.l2[j + 1], text: kind + ' | ' + frameTxt(s) + (tag ? ' | 802.1Q VLAN ' + tag : ''), c: s.c, info: s, tag, reply: kind.includes('reply') })
    }
    const n = plan.segs[i + 1];
    if (n) ev.push({ a: s.Y.id, b: null, text: routerNote(s, n), k: 'rt' })
  });
  return ev
}

/* quick ping: list of devices + color per cable + a short note at each router */
function planTrip(plan) {
  const ids = [], info = [];
  plan.segs.forEach((s, i) => {
    s.l2.forEach((id, j) => { if (!(j == 0 && ids.length)) ids.push(id) });
    for (let j = 0; j < s.l2.length - 1; j++) info.push({ c: s.c, note: j == s.l2.length - 2 && plan.segs[i + 1] ? 'MAC חדש · TTL ' + plan.segs[i + 1].ttl : null })
  });
  return { ids: ids.length ? ids : [plan.last.id], info }
}
