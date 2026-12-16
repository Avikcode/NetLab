/* step 7: dynamic NAT pool, OSPF cost and default-information originate */
function natg(x, a) {
  return !!x.statics?.some(s => s.global == a) || NAT.some(e => e.r == x.id && e.global == a)
}

function dynGlobal(d, l) {
  const p = d.npools?.[d.dyn.pool];
  if (!p) return null;
  const have = NAT.find(e => e.r == d.id && e.local == l && e.pool);
  if (have) return have.global;
  const ph = (d.ntab || []).find(e => e.simple && e.local == l);
  if (ph) {
    NAT.push({
      r: d.id,
      local: l,
      global: ph.global,
      pool: 1
    });
    return ph.global
  }
  if (d.dyn.ov) {
    NAT.push({
      r: d.id,
      local: l,
      global: p.s,
      pool: 1
    });
    return p.s
  }
  const used = NAT.filter(e => e.r == d.id && e.pool).map(e => e.global).concat((d.ntab || []).filter(e => e.simple).map(e => e.global));
  for (let n = num(p.s); n <= num(p.e); n++) {
    const ip = [24, 16, 8, 0].map(s => n >>> s & 255).join('.');
    if (!used.includes(ip)) {
      NAT.push({
        r: d.id,
        local: l,
        global: ip,
        pool: 1
      });
      return ip
    }
  }
  return null
}
CMDS.push(['ip', 'nat', 'pool', '*', '*', '*', 'netmask', '*'], ['ip', 'nat', 'inside', 'source', 'list', '*', 'pool', '*'], ['ip', 'nat', 'inside', 'source', 'list', '*', 'pool', '*', 'overload'], ['clear', 'ip', 'nat', 'translation', '*'], ['ip', 'ospf', 'cost', '*'], ['ip', 'ospf', 'priority', '*'], ['default-information', 'originate'], ['show', 'ip', 'nat', 'statistics']);
/* layer of extra() - priority order: 90-layers.js */
function cmdNatPoolOspfCost(d, c, m, say, next) {
  if (d.t != 'rt' || m.ask) return next(d, c, m, say);
  let r;
  const cfg = m.m != '>' && m.m != '#',
    done = () => {
      save();
      draw();
      return true
    };
  if ((r = c.match(/^ip\s+nat\s+pool\s+(\S+)\s+(\S+)\s+(\S+)\s+(?:netmask|prefix-length)\s+(\S+)$/i)) && cfg) {
    if (num(r[2]) == null || num(r[3]) == null || num(r[2]) > num(r[3])) {
      say('% Invalid pool range');
      return true
    }
    snap();
    (d.npools = d.npools || {})[r[1]] = {
      s: r[2],
      e: r[3],
      mask: r[4]
    };
    return done()
  }
  if ((r = c.match(/^ip\s+nat\s+inside\s+source\s+list\s+(\S+)\s+pool\s+(\S+)(\s+overload)?$/i)) && cfg) {
    if (!d.npools?.[r[2]]) {
      say('% Pool ' + r[2] + ' not defined');
      return true
    }
    snap();
    d.dyn = {
      list: r[1],
      pool: r[2],
      ov: !!r[3]
    };
    return done()
  }
  if (/^clear\s+ip\s+nat\s+tr/i.test(c)) {
    NAT = [];
    d.ntab = [];
    save();
    say('[OK]');
    return true
  }
  if ((r = c.match(/^ip\s+ospf\s+cost\s+(\d+)$/i)) && m.m == 'i') {
    if (+r[1] < 1 || +r[1] > 65535) {
      say('% Invalid cost');
      return true
    }
    snap();
    (d.ocost = d.ocost || {})[m.p] = +r[1];
    return done()
  }
  if ((r = c.match(/^ip\s+ospf\s+priority\s+(\d+)$/i)) && m.m == 'i') {
    (d.oprio = d.oprio || {})[m.p] = +r[1];
    return done()
  }
  if (m.m == 'r' && /^default-information\s+originate$/i.test(c)) {
    d.defOrig = true;
    return done()
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgNatPoolOspfCost(d, next) {
  const o = [next(d)];
  for (const n in d.npools || {}) {
    const p = d.npools[n];
    o.push('ip nat pool ' + n + ' ' + p.s + ' ' + p.e + ' netmask ' + p.mask)
  }
  if (d.dyn) o.push('ip nat inside source list ' + d.dyn.list + ' pool ' + d.dyn.pool + (d.dyn.ov ? ' overload' : ''));
  for (const p in d.ocost || {}) o.push('interface ' + pname(d, +p), ' ip ospf cost ' + d.ocost[p]);
  let s = o.join('\n');
  if (d.defOrig) s = s.replace(/(router ospf 1(?:\n network [^\n]*)*)/, '$1\n default-information originate');
  return s
}
