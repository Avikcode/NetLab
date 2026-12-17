/* Several cables between the same two devices (e.g. two switches, for EtherChannel):
   - drawn side by side instead of on top of each other (cables, port lights and port names move together)
   - a bundled EtherChannel gets an oval across its cables with "Po N", like Packet Tracer
   - "show etherchannel summary" in the real IOS format, and bundled ports show as Po N in "show spanning-tree" */
const pairKey = l => [l.a, l.b].sort((x, y) => x - y).join('-');
function parallelGroups() {
  const g = {};
  S.l.forEach((l, i) => (g[pairKey(l)] = g[pairKey(l)] || []).push(i));
  return Object.values(g).filter(x => x.length > 1)
}
const PAR_GAP = 16;
const drawPar0 = draw;
draw = function() {
  drawPar0.apply(this, arguments);
  const g = document.querySelector('#net>g');
  if (!g) return;
  g.querySelectorAll(':scope>.ecring').forEach(x => x.remove());
  let rings = '';
  parallelGroups().forEach(ix => {
    const l0 = S.l[ix[0]], A = dev(Math.min(l0.a, l0.b)), B = dev(Math.max(l0.a, l0.b));
    if (!A || !B) return;
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1, nx = -(B.y - A.y) / len, ny = (B.x - A.x) / len;
    ix.forEach((i, k) => {
      const o = (k - (ix.length - 1) / 2) * PAR_GAP, t = `translate(${(nx * o).toFixed(1)} ${(ny * o).toFixed(1)})`;
      g.querySelectorAll(`:scope>[data-l="${i}"],:scope>[data-pl="${i}"],:scope>g[data-x="${i}"]`).forEach(e => {
        if (e.tagName == 'g') { const m = (e.getAttribute('transform') || '').match(/translate\(([-\d.]+),?\s*([-\d.]+)\)/); if (m) e.setAttribute('transform', `translate(${+m[1] + nx * o},${+m[2] + ny * o})`) }
        else if (e.tagName == 'text' && o) {
          /* port names go to the outer side of their own cable, so two names at one switch never overlap */
          const x = +e.getAttribute('x'), y = +e.getAttribute('y'), d0 = Math.hypot(x - A.x, y - A.y) < Math.hypot(x - B.x, y - B.y) ? A : B;
          const c = (x - d0.x) * nx + (y - d0.y - 4) * ny, want = o + Math.sign(o) * 11, k = want - c;
          e.setAttribute('transform', `translate(${(nx * k).toFixed(1)} ${(ny * k).toFixed(1)})`)
        }
        else e.setAttribute('transform', t)
      })
    });
    /* EtherChannel: the cables of one bundle get an oval across them */
    const by = {};
    ix.forEach((i, k) => { const b = bundle(S.l[i]); if (b) (by[b] = by[b] || []).push(k) });
    Object.values(by).filter(ks => ks.length > 1).forEach(ks => {
      const l = S.l[ix[ks[0]]], [[d, p]] = ends(l).filter(([x]) => x.t == 'sw'), n = d?.sw?.[p]?.ch?.n;
      const mid = (Math.min(...ks) + Math.max(...ks)) / 2 - (ix.length - 1) / 2, cx = (A.x + B.x) / 2 + nx * mid * PAR_GAP, cy = (A.y + B.y) / 2 + ny * mid * PAR_GAP;
      const ang = Math.atan2(B.y - A.y, B.x - A.x) * 180 / Math.PI, ry = (Math.max(...ks) - Math.min(...ks)) * PAR_GAP / 2 + 10;
      rings += `<g class="ecring" transform="translate(${cx.toFixed(1)},${cy.toFixed(1)})"><ellipse rx="9" ry="${ry}" transform="rotate(${ang.toFixed(1)})" fill="none" stroke="var(--acc)" stroke-width="2.5"/><text y="${-ry - 8}" style="font-weight:700;fill:var(--acc)">Po${n ?? ''}</text></g>`
    })
  });
  if (rings) g.insertAdjacentHTML('beforeend', rings)
};

/* --- show etherchannel summary, like IOS --- */
const ecProto = mode => mode == 'active' || mode == 'passive' ? 'LACP' : mode == 'on' ? '-' : 'PAgP';
function ecPortFlag(d, p) {
  const l = S.l.find(l => l.a == d.id && l.ap == p || l.b == d.id && l.bp == p);
  if (!l || portOff(d, p)) return 'D';
  if (bundle(l)) return 'P';
  const [o] = ends(l).filter(([x, q]) => !(x === d && q == p)), oc = o?.[0]?.sw?.[o[1]]?.ch;
  return oc ? 's' : 'I'
}
function showEcSummary(d) {
  const groups = {};
  Object.entries(d.sw || {}).forEach(([p, v]) => { if (v.ch) (groups[v.ch.n] = groups[v.ch.n] || []).push([+p, v.ch.mode]) });
  const o = ['Flags:  D - down        P - bundled in port-channel', '        I - stand-alone s - suspended', '        H - Hot-standby (LACP only)', '        R - Layer3      S - Layer2', '        U - in use      f - failed to allocate aggregator', '', '        M - not in use, minimum links not met', '        u - unsuitable for bundling', '        w - waiting to be aggregated', '        d - default port', '', '',
    'Number of channel-groups in use: ' + Object.keys(groups).length, 'Number of aggregators:           ' + Object.keys(groups).length, '',
    'Group  Port-channel  Protocol    Ports', '------+-------------+-----------+-----------------------------------------------'];
  Object.entries(groups).sort((a, b) => a[0] - b[0]).forEach(([n, ps]) => {
    const flags = ps.map(([p]) => ecPortFlag(d, p)), up = flags.includes('P');
    o.push(String(n).padEnd(7) + ('Po' + n + '(S' + (up ? 'U' : 'D') + ')').padEnd(16) + ecProto(ps[0][1]).padEnd(10) + ps.map(([p], k) => ('Fa0/' + (p + 1) + '(' + flags[k] + ')').padEnd(12)).join('').trimEnd())
  });
  return o.join('\n')
}
function cmdEtherchannelView(d, c, m, say, next) {
  if (d.t == 'sw' && (m.m == '#' || m.m == '>') && /^sh\w*\s+eth\w*(\s+su\w*)?$/i.test(c.trim())) {
    say(showEcSummary(d));
    return true
  }
  return next(d, c, m, say)
}
/* show spanning-tree: the member ports of a bundled EtherChannel are one line "Po N" */
const showStpEc0 = showStp;
showStp = function(d, v) {
  const t = showStpEc0.apply(this, arguments);
  if (!t || !d.sw) return t;
  const po = {};
  Object.entries(d.sw).forEach(([p, c]) => {
    const l = c.ch && S.l.find(l => l.a == d.id && l.ap == +p || l.b == d.id && l.bp == +p);
    if (l && bundle(l)) (po[c.ch.n] = po[c.ch.n] || []).push(+p)
  });
  if (!Object.keys(po).length) return t;
  const member = {};
  Object.entries(po).forEach(([n, ps]) => ps.forEach(p => member['Fa0/' + (p + 1)] = n));
  const out = [], done_ = {};
  t.split('\n').forEach(line => {
    const k = line.slice(0, 20).trim(), n = member[k];
    if (n == null) { out.push(line.replace(/Port\s+(\d+)\(FastEthernet0\/(\d+)\)/, (s, a, b) => member['Fa0/' + b] != null ? 'Port        ' + (64 + +member['Fa0/' + b]) + '(Port-channel' + member['Fa0/' + b] + ')' : s)); return }
    if (done_[n]) return;
    done_[n] = 1;
    const cost = po[n].length >= 2 ? 12 : 19;
    out.push(('Po' + n).padEnd(20) + line.slice(20, 29) + String(cost).padEnd(10) + ('128.' + (64 + +n)).padEnd(9) + 'Shr')
  });
  return out.join('\n')
};
