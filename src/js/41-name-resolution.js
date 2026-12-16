/* ===== name resolution: lab device names, ip host table ===== */
const resolveNm = resolve;
resolve = function(d, n) {
  if (num(n) != null) return n;
  let r = resolveNm(d, n);
  if (r) return r;
  const nm = String(n).trim().toLowerCase().replace(/\.(local|lan)$/, '');
  if (d.hosts && d.hosts[nm]) return d.hosts[nm];
  if (d.t == 'pc' || d.t == 'sv') {
    const x = S.d.find(x => x.name.toLowerCase() == nm);
    if (x) {
      const f = x.if.find(f => f && f.ip) || (x.sub || []).find(f => f && f.ip) || Object.values(x.svi || {}).find(f => f && f.ip);
      if (f) return f.ip
    }
  }
};
CMDS.push(['ip', 'host', '*', '*'], ['no', 'ip', 'host', '*'], ['show', 'hosts']);
/* layer of extra() - priority order: 90-layers.js */
function cmdNameResolution(d, c, m, say, next) {
  if ((d.t == 'rt' || d.t == 'sw') && !m.ask) {
    let r;
    if (m.m == 'c' && (r = c.match(/^ip\s+host\s+(\S+)\s+(\S+)$/i))) {
      if (num(r[2]) == null) {
        say('% Invalid input detected at \'^\' marker.');
        return true
      }
      snap();
      d.hosts = d.hosts || {};
      d.hosts[r[1].toLowerCase()] = r[2];
      save();
      return true
    }
    if (m.m == 'c' && (r = c.match(/^no\s+ip\s+host\s+(\S+)$/i))) {
      snap();
      if (d.hosts) delete d.hosts[r[1].toLowerCase()];
      save();
      return true
    }
    if (/^sh\w*\s+hosts$/i.test(c)) {
      const h = Object.entries(d.hosts || {});
      say('Default domain is ' + (d.domain || 'not set') + '\nName/address lookup uses domain service\nName servers are 255.255.255.255\n\nCodes: UN - unknown, EX - expired, OK - OK, ?? - revalidate\n       temp - temporary, perm - permanent\n       NA - Not Applicable None - Not defined\n\nHost                      Port  Flags      Age Type   Address(es)\n' + h.map(([k, v]) => k.padEnd(26) + 'None  (perm, OK)  0   IP     ' + v).join('\n'));
      return true
    }
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgNameResolution(d, next) {
  let t = next(d);
  if ((d.t != 'rt' && d.t != 'sw') || !d.hosts || !Object.keys(d.hosts).length) return t;
  const L = t.split('\n'),
    i = L.findIndex(l => /^interface /.test(l)),
    g = Object.entries(d.hosts).map(([k, v]) => 'ip host ' + k + ' ' + v);
  if (i < 0) L.push(...g);
  else L.splice(i, 0, ...g);
  return L.join('\n')
}
/* layer of helpModes() - priority order: 90-layers.js */
function helpModesNameResolution(j, next) {
  if (/^(no )?ip host/.test(j)) return ['c'];
  return next(j)
}
