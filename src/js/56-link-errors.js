/* ===== interface errors: duplex and speed mismatch =====
 * speed: both ends fixed to different speeds = no link (speedBadL in 02-network.js: down/down, no traffic).
 * duplex: a side left on auto facing a side with a fixed duplex falls back to half duplex (like real gear).
 * Half on one end and full on the other = duplex mismatch: the link stays up, but some pings are lost (!!.!!),
 * the half side counts collisions / late collisions, the full side counts CRC errors and runts,
 * and CDP logs %CDP-4-DUPLEX_MISMATCH. clear counters resets the counters. */
CMDS.push(['clear', 'counters'], ['clear', 'counters', '*']);

/* the cable on port p and the device + port at its other end */
function linkOn(d, p) { return S.l.find(l => l.a == d.id && l.ap == p || l.b == d.id && l.bp == p) || null }
function linkEnd(d, p) {
  const l = linkOn(d, p);
  if (!l) return null;
  const [o, q] = l.a == d.id && l.ap == p ? [l.b, l.bp] : [l.a, l.ap], x = S.d.find(k => k.id == o);
  return x ? [x, q] : null
}
const dupSet = (d, p) => d.t == 'rt' || d.t == 'sw' ? d.dup?.[p] || 'auto' : 'auto';
/* the duplex the port really runs */
function dupEff(d, p) {
  const me = dupSet(d, p);
  if (me != 'auto') return me;
  const o = linkEnd(d, p);
  return o && dupSet(o[0], o[1]) != 'auto' ? 'half' : 'full'
}
function spdEff(d, p) {
  const me = d.spd?.[p], o = linkEnd(d, p), ot = o ? o[0].spd?.[o[1]] : null;
  if (typeof me == 'number') return me;
  if (typeof ot == 'number') return ot;
  const gi = x => x && (x[0].t == 'rt' ? true : x[0].t == 'sw' ? /^g/.test(pname(x[0], x[1])) : false);
  return gi([d, p]) && (!o || gi(o)) ? 1000 : 100
}
function dupBadL(l) {
  const a = S.d.find(k => k.id == l.a), b = S.d.find(k => k.id == l.b);
  return !!a && !!b && !speedBadL(l) && dupEff(a, l.ap) != dupEff(b, l.bp)
}
/* does the path from d to ip cross a cable with a duplex mismatch? */
function dupLossy(d, ip) {
  if (!S.l.some(dupBadL)) return false;
  try {
    const pl = pktPlan(d, ip);
    for (const s of pl.segs)
      for (let i = 0; i < s.l2.length - 1; i++) {
        const u = s.l2[i], v = s.l2[i + 1];
        if (S.l.some(l => (l.a == u && l.b == v || l.a == v && l.b == u) && dupBadL(l))) return true
      }
  } catch (e) {}
  return false
}

/* show interfaces: the real duplex/speed, and growing error counters on a mismatched cable */
const ifBlockDup = ifBlock;
ifBlock = function (d, p, sub) {
  let s = ifBlockDup(d, p, sub);
  if (typeof p != 'number' || sub != null || !linked(d, p)) return s;
  if (stOf(d, p)[0] == 'up') {
    const du = dupEff(d, p);
    s = s.replace(/  (Full|Half|Auto)-duplex, [^\n]*/, '  ' + du[0].toUpperCase() + du.slice(1) + '-duplex, ' + spdEff(d, p) + 'Mb/s, media type is RJ45')
  }
  const l = linkOn(d, p);
  if (l && dupBadL(l)) {
    l.errN = (l.errN || 0) + 37;
    const n = l.errN;
    if (dupEff(d, p) == 'half') s = s.replace('     0 output errors, 0 collisions, 0 interface resets', '     ' + Math.round(n / 4) + ' output errors, ' + n * 3 + ' collisions, 0 interface resets\n     0 babbles, ' + Math.round(n / 4) + ' late collision, ' + n + ' deferred');
    else s = s.replace('     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored', '     ' + Math.round(n * 1.4) + ' input errors, ' + n + ' CRC, ' + Math.round(n / 3) + ' frame, 0 overrun, 0 ignored\n     ' + Math.round(n / 2) + ' runts, 0 giants, 0 throttles')
  }
  return s
};

/* commands (layer of extra(): 90-layers.js) */
function cmdLinkErrors(d, c, m, say, next) {
  if (m.ask || (d.t != 'rt' && d.t != 'sw')) return next(d, c, m, say);
  const t = c.trim().replace(/\s+/g, ' ');
  if (/^clear counters( .*)?$/i.test(t) && m.m == '#') {
    say('Clear "show interface" counters on all interfaces [confirm]');
    S.l.forEach(l => { if (l.a == d.id || l.b == d.id) delete l.errN });
    return true
  }
  if (m.m == 'i' && /^(no )?(duplex|speed)\b/i.test(t)) {
    const ps = m.range ? (m.range.list || m.range) : [m.p], before = ps.map(p => { const l = linkOn(d, p); return l ? [speedBadL(l), dupBadL(l)] : [false, false] });
    const res = next(d, c, m, say);
    (Array.isArray(ps) ? ps : []).forEach((p, i) => {
      const l = typeof p == 'number' ? linkOn(d, p) : null, o = l && linkEnd(d, p);
      if (!l || !o) return;
      const sb = speedBadL(l), db = dupBadL(l);
      if (sb && !before[i][0]) say('%LINK-3-UPDOWN: Interface ' + ifLong(d, p) + ', changed state to down\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + ifLong(d, p) + ', changed state to down');
      if (!sb && before[i][0]) say('%LINK-3-UPDOWN: Interface ' + ifLong(d, p) + ', changed state to up\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + ifLong(d, p) + ', changed state to up');
      if (db && !before[i][1] && (o[0].t == 'rt' || o[0].t == 'sw'))
        say('%CDP-4-DUPLEX_MISMATCH: duplex mismatch discovered on ' + ifLong(d, p) + ' (not ' + dupEff(o[0], o[1]) + ' duplex), with ' + o[0].name + ' ' + ifLong(o[0], o[1]) + ' (' + dupEff(o[0], o[1]) + ' duplex).')
    });
    return res
  }
  return next(d, c, m, say)
}
