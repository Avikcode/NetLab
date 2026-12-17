/* More OSPF for CCNA:
   - authentication: ip ospf authentication [message-digest|null], ip ospf authentication-key K,
     ip ospf message-digest-key N md5 K, area N authentication [message-digest]; a mismatch = no neighbor (like IOS)
   - show ip ospf neighbor detail
   - router-id changed while OSPF runs: IOS message; the new ID is used after "clear ip ospf process"
   - "show ip ospf" lists the areas; inter-area routes are "O IA" (ospfAreas, used by ribOf) */
WORDS.push('authentication', 'authentication-key', 'message-digest', 'message-digest-key', 'md5', 'detail');
CMDS.push(['ip', 'ospf', 'authentication'], ['ip', 'ospf', 'authentication', '*'], ['ip', 'ospf', 'authentication-key', '*'], ['ip', 'ospf', 'message-digest-key', '*', 'md5', '*'],
  ['no', 'ip', 'ospf', 'authentication'], ['no', 'ip', 'ospf', 'authentication-key'], ['no', 'ip', 'ospf', 'message-digest-key', '*'],
  ['area', '*', 'authentication'], ['area', '*', 'authentication', 'message-digest'], ['no', 'area', '*', 'authentication'], ['show', 'ip', 'ospf', 'neighbor', 'detail']);

/* the areas this router has OSPF interfaces in */
function ospfAreaSet(d) {
  return new Set(ips(d).map(f => area(d, f)).filter(a => a != null).map(String))
}
/* which authentication an OSPF interface uses: the interface setting wins over the area setting */
function oauthOf(r, p) {
  const i = r.oauth?.[p] || {}, a = r.oareaAuth?.[String(area(r, { ...(ips(r).find(f => f.p === p) || {}), p }) ?? '')];
  const type = i.type || a || 'null';
  return { type, key: i.key || '', md5: i.md5 || null }
}
function ospfAuthOK(r, rp, x, xp) {
  const a = oauthOf(r, rp), b = oauthOf(x, xp);
  if (a.type != b.type) return false;
  if (a.type == 'plain') return a.key == b.key;
  if (a.type == 'md5') return !!a.md5 && !!b.md5 && a.md5.n == b.md5.n && a.md5.k == b.md5.k;
  return true
}
const ospfTimersOK0 = ospfTimersOK;
ospfTimersOK = function(r, rp, x, xp) { return ospfTimersOK0(r, rp, x, xp) && ospfAuthOK(r, rp, x, xp) };

/* router-id: changing it while OSPF has neighbors waits for "clear ip ospf process" */
const ridOf0 = ridOf;
ridOf = function(r) { return r.ridAct || ridOf0(r) };

function cmdOspfMore(d, c, m, say, next) {
  if (d.t != 'rt' || m.ask) return next(d, c, m, say);
  let r;
  const ok = () => { save(); draw(); return true };
  if (m.m == 'i' && !m.s && d.t == 'rt') {
    const ps = m.range || [m.p], set = f => { snap(); d.oauth = d.oauth || {}; ps.forEach(p => { d.oauth[p] = d.oauth[p] || {}; f(d.oauth[p]) }); return ok() };
    if ((r = c.match(/^ip\s+ospf\s+authentication(?:\s+(message-digest|null))?$/i))) return set(o => o.type = !r[1] ? 'plain' : /^m/i.test(r[1]) ? 'md5' : 'null');
    if ((r = c.match(/^ip\s+ospf\s+authentication-key\s+(\S+)$/i))) return set(o => o.key = r[1]);
    if ((r = c.match(/^ip\s+ospf\s+message-digest-key\s+(\d+)\s+md5\s+(\S+)$/i))) return set(o => o.md5 = { n: +r[1], k: r[2] });
    if (/^no\s+ip\s+ospf\s+authentication$/i.test(c)) return set(o => delete o.type);
    if (/^no\s+ip\s+ospf\s+authentication-key/i.test(c)) return set(o => delete o.key);
    if (/^no\s+ip\s+ospf\s+message-digest-key/i.test(c)) return set(o => delete o.md5);
  }
  if (m.m == 'r' && (!m.proto || m.proto == 'ospf')) {
    if ((r = c.match(/^area\s+(\S+)\s+authentication(\s+message-digest)?$/i))) { snap(); d.oareaAuth = d.oareaAuth || {}; d.oareaAuth[r[1]] = r[2] ? 'md5' : 'plain'; return ok() }
    if ((r = c.match(/^no\s+area\s+(\S+)\s+authentication/i))) { snap(); if (d.oareaAuth) delete d.oareaAuth[r[1]]; return ok() }
    if ((r = c.match(/^router-id\s+(\d+\.\d+\.\d+\.\d+)$/i)) && d.ospf && nbrs(d).length && r[1] != ridOf(d)) {
      if (!d.ridAct) d.ridAct = ridOf(d);
      if (r[1] == d.ridAct) delete d.ridAct;
      const res = next(d, c, m, say);
      if (d.ridAct) say('% OSPF: Reload or use "clear ip ospf process" command, for this to take effect');
      return res
    }
  }
  if ((m.m == '#') && /^clear\s+ip\s+ospf(\s+\d+)?\s+process$/i.test(c)) {
    if (d.ridAct) { delete d.ridAct; save(); draw() }
    return next(d, c, m, say)
  }
  if ((m.m == '#' || m.m == '>') && /^sh\w*\s+ip\s+ospf\s+nei\w*\s+det\w*$/i.test(c)) {
    ospfSync();
    const rows = ospfNbrRows(d);
    say(rows.map(x => {
      const st = S.odr?.[d.id + ':' + x.p] || {}, dr = st.dr ? dev(st.dr) : null, bdr = st.bdr ? dev(st.bdr) : null;
      const drIp = dr ? (ips(dr).find(f => same(f.ip, x.ip, (ips(d).find(g => g.p === x.p) || {}).mask || '255.255.255.0')) || {}).ip || '0.0.0.0' : '0.0.0.0';
      const bdrIp = bdr ? (ips(bdr).find(f => same(f.ip, x.ip, (ips(d).find(g => g.p === x.p) || {}).mask || '255.255.255.0')) || {}).ip || '0.0.0.0' : '0.0.0.0';
      const a = area(d, { ...(ips(d).find(f => f.p === x.p) || {}), p: x.p });
      const p2p = d.onet?.[x.p] == 'point-to-point';
      return [' Neighbor ' + x.rid + ', interface address ' + x.ip, '    In the area ' + a + ' via interface ' + ifLong(d, x.p), '    Neighbor priority is ' + x.pri + ', State is ' + x.state.split('/')[0] + ', 6 state changes',
        '    DR is ' + (p2p ? '0.0.0.0' : drIp) + ' BDR is ' + (p2p ? '0.0.0.0' : bdrIp), '    Options is 0x12 in Hello (E-bit, L-bit)', '    Options is 0x52 in DBD (E-bit, L-bit, O-bit)', '    LLS Options is 0x1 (LR)',
        '    Dead timer due in 00:00:3' + (1 + x.x.id % 9), '    Neighbor is up for 00:09:4' + (x.x.id % 10), '    Index 1/1/1, retransmission queue length 0, number of retransmission 0',
        '    First 0x0(0)/0x0(0)/0x0(0) Next 0x0(0)/0x0(0)/0x0(0)', '    Last retransmission scan length is 0, maximum is 0', '    Last retransmission scan time is 0 msec, maximum is 0 msec'].join('\n')
    }).join('\n'));
    return true
  }
  /* show ip ospf interface: the authentication line; show ip ospf: the areas */
  if ((m.m == '#' || m.m == '>') && (/^sh\w*\s+ip\s+ospf\s+int\w*(\s+(?!br)\S+)?$/i.test(c) || /^sh\w*\s+ip\s+ospf$/i.test(c))) {
    const buf = [];
    const res = next(d, c, m, t => buf.push(t));
    let t = buf.join('\n');
    if (/\s+int/i.test(c)) {
      t = t.split(/\n(?=\S)/).map(block => {
        const f = ips(d).find(f => typeof f.p == 'number' && block.startsWith(ifLong(d, f.p) + ' '));
        if (!f) return block;
        const a = oauthOf(d, f.p), line = a.type == 'plain' ? '  Simple password authentication enabled' : a.type == 'md5' ? '  Cryptographic authentication enabled\n    Youngest key id is ' + (a.md5?.n ?? 0) : '';
        return line ? block.replace(/(\n  Neighbor Count is [^\n]*)/, '$1\n' + line) : block
      }).join('\n')
    } else if (d.ospf) {
      const per = {};
      ips(d).forEach(f => { const a = area(d, f); if (a != null) per[a] = (per[a] || 0) + 1 });
      t += '\n' + Object.keys(per).sort((x, y) => x - y).map(a => '    Area ' + (a == '0' ? 'BACKBONE(0)' : a) + '\n        Number of interfaces in this area is ' + per[a] + '\n        Area has ' + (d.oareaAuth?.[a] == 'md5' ? 'message digest authentication' : d.oareaAuth?.[a] ? 'simple password authentication' : 'no authentication') + '\n        SPF algorithm executed 4 times\n        Number of LSA ' + (2 + per[a]) + '. Checksum Sum 0x01e3a2').join('\n')
    }
    say(t);
    return res
  }
  return next(d, c, m, say)
}
/* running-config: authentication lines */
/* layer of config() - priority order: 90-layers.js */
function cfgOspfMore(d, next) {
  let t = next(d);
  if (d.t != 'rt' || typeof t != 'string') return t;
  const L = t.split('\n');
  Object.entries(d.oauth || {}).forEach(([p, o]) => {
    const i = L.findIndex(l => l.trim().toLowerCase() == ('interface ' + pname(d, +p)).toLowerCase() || l.trim() == 'interface ' + ifLong(d, +p));
    if (i < 0) return;
    const add = [];
    if (o.type) add.push(' ip ospf authentication' + (o.type == 'md5' ? ' message-digest' : o.type == 'null' ? ' null' : ''));
    if (o.key) add.push(' ip ospf authentication-key ' + o.key);
    if (o.md5) add.push(' ip ospf message-digest-key ' + o.md5.n + ' md5 ' + o.md5.k);
    let j = i + 1;
    while (j < L.length && L[j].startsWith(' ')) j++;
    L.splice(j, 0, ...add)
  });
  const ri = L.findIndex(l => /^router ospf /.test(l));
  if (ri >= 0 && d.oareaAuth) L.splice(ri + 1, 0, ...Object.entries(d.oareaAuth).map(([a, ty]) => ' area ' + a + ' authentication' + (ty == 'md5' ? ' message-digest' : '')));
  return L.join('\n')
}
