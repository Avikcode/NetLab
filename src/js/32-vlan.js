/* ===== VLAN database, trunk allowed/native vlan, show vlan, show interfaces trunk ===== */
function vlanIds(d) {
  const t = new Set([1]);
  Object.keys(d.vlans || {}).forEach(k => t.add(+k));
  if (!d.vlans)
    for (const q in d.sw || {}) {
      const c = d.sw[q];
      if (c && c.mode != 'trunk' && c.vlan) t.add(c.vlan)
    }
  return [...t].sort((a, b) => a - b)
}

function vlanMake(d, v, name) {
  if (!d.vlans) {
    d.vlans = {};
    vlanIds(d).forEach(i => d.vlans[i] = i == 1 ? 'default' : 'VLAN' + String(i).padStart(4, '0'))
  }
  if (d.vlans[v] == null) d.vlans[v] = 'VLAN' + String(v).padStart(4, '0');
  if (name) d.vlans[v] = name
}

function parseVl(t) {
  const o = new Set();
  for (const x of String(t).split(',')) {
    const r = x.match(/^(\d+)(?:-(\d+))?$/);
    if (!r) return null;
    const a = +r[1],
      b = r[2] ? +r[2] : a;
    if (a < 1 || b > 4094 || a > b) return null;
    for (let i = a; i <= b; i++) o.add(i)
  }
  return [...o].sort((a, b) => a - b)
}

function rangeStr(l) {
  if (!l.length) return 'none';
  const o = [];
  let a = l[0],
    b = a;
  for (let i = 1; i <= l.length; i++) {
    if (l[i] == b + 1) {
      b = l[i];
      continue
    }
    o.push(a == b ? '' + a : a + '-' + b);
    a = b = l[i]
  }
  return o.join(',')
}

function allowedList(c) {
  const all = Array.from({
    length: 4094
  }, (_, i) => i + 1);
  return all.filter(v => alw(c, v))
}

function allowedStr(c) {
  return rangeStr(allowedList(c))
}

function vlanName(d, v) {
  return d.vlans?.[v] != null ? d.vlans[v] : v == 1 ? 'default' : 'VLAN' + String(v).padStart(4, '0')
}

function showVlan(d, only) {
  const ids = vlanIds(d).filter(v => only == null || v == only);
  if (only != null && !ids.length) return 'VLAN id ' + only + ' not found in current VLAN database';
  const o = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
  ids.forEach(v => {
    const ps = [];
    for (let q = 0; q < ports(d); q++) {
      const c = d.sw?.[q] || {};
      if (c.mode == 'trunk') continue;
      if ((c.vlan || 1) == v) ps.push('Fa0/' + (q + 1))
    }
    const lines = [];
    let cur = '';
    ps.forEach(x => {
      if ((cur + ', ' + x).length > 31 && cur) {
        lines.push(cur + ',');
        cur = x
      } else cur = cur ? cur + ', ' + x : x
    });
    lines.push(cur);
    o.push(String(v).padEnd(5) + vlanName(d, v).padEnd(33) + 'active    ' + lines[0]);
    lines.slice(1).forEach(l => o.push(' '.repeat(48) + l))
  });
  if (only == null) o.push('1002 fddi-default                     act/unsup', '1003 token-ring-default               act/unsup', '1004 fddinet-default                  act/unsup', '1005 trnet-default                    act/unsup');
  return o.join('\n')
}

function showTrunk(d) {
  const tr = [];
  for (let q = 0; q < ports(d); q++) {
    const c = d.sw?.[q] || {};
    if (c.mode == 'trunk' && linked(d, q) && !c.off) tr.push([q, c])
  }
  if (!tr.length) return '';
  const ids = vlanIds(d),
    P = q => ('Fa0/' + (q + 1)).padEnd(12);
  return ['Port        Mode             Encapsulation  Status        Native vlan', ...tr.map(([q, c]) => P(q) + 'on'.padEnd(17) + '802.1q'.padEnd(15) + 'trunking'.padEnd(14) + (c.native || 1)), '', 'Port        Vlans allowed on trunk', ...tr.map(([q, c]) => P(q) + allowedStr(c)), '', 'Port        Vlans allowed and active in management domain', ...tr.map(([q, c]) => P(q) + rangeStr(ids.filter(v => alw(c, v)))), '', 'Port        Vlans in spanning tree forwarding state and not pruned', ...tr.map(([q, c]) => P(q) + rangeStr(ids.filter(v => alw(c, v))))].join('\n')
}
const CM1 = [
  ['switchport', 'trunk', 'allowed', 'vlan', '*'],
  ['switchport', 'trunk', 'native', 'vlan', '*'],
  ['switchport', 'trunk', 'encapsulation', 'dot1q'],
  ['no', 'switchport', 'trunk', 'allowed', 'vlan'],
  ['no', 'switchport', 'trunk', 'native', 'vlan'],
  ['encapsulation', 'dot1q', '*', 'native'],
  ['show', 'vlan'],
  ['show', 'vlan', 'brief'],
  ['show', 'vlan', 'id', '*'],
  ['no', 'vlan', '*'],
  ['name', '*'],
  ['show', 'interfaces', 'trunk']
];
CMDS.push(...CM1, ['no', 'switchport', 'access', 'vlan'], ['no', 'switchport', 'access', 'vlan', '*']);
[
  ['switchport', 'trunk', '*'],
  ['name', '*']
].forEach(x => {
  const i = NOOP.findIndex(q => q.join(' ') == x.join(' '));
  if (i >= 0) NOOP.splice(i, 1)
});
/* layer of extra() - priority order: 90-layers.js */
function cmdVlan(d, c, m, say, next) {
  if (d.t == 'sw' && !m.ask) {
    const cfg = m.m != '>' && m.m != '#',
      done = () => {
        save();
        draw();
        return true
      };
    let r;
    if (m.m == 'v' && m.vl != null && (r = c.match(/^name\s+(\S+)$/i))) {
      snap();
      vlanMake(d, m.vl, r[1]);
      return done()
    }
    if (cfg && m.m != 'v' && (r = c.match(/^no\s+vlan\s+(\d+)$/i))) {
      const v = +r[1];
      if (v == 1 || v > 1000 && v < 1006) {
        say('% Default VLAN 1 may not be deleted.');
        return true
      }
      snap();
      vlanMake(d, 9999);
      delete d.vlans[9999];
      delete d.vlans[v];
      return done()
    }
    if (cfg && m.m == 'i') {
      const ps = m.range ? m.range : [m.p],
        each = f => {
          snap();
          ps.forEach(q => {
            d.sw = d.sw || {};
            const k = d.sw[q] || (d.sw[q] = {});
            f(k)
          });
          return done()
        };
      if ((r = c.match(/^sw\w*\s+tr\w*\s+allowed\s+vlan\s+(all|none)$/i))) {
        return each(k => {
          r[1].toLowerCase() == 'all' ? delete k.allowed : k.allowed = {
            inc: []
          }
        })
      }
      if ((r = c.match(/^sw\w*\s+tr\w*\s+allowed\s+vlan\s+(?:(add|remove|except)\s+)?(\S+)$/i))) {
        const l = parseVl(r[2]);
        if (!l) {
          say('% Invalid input detected (VLAN list)');
          return true
        }
        const md = r[1] && r[1].toLowerCase();
        return each(k => {
          if (!md) k.allowed = {
            inc: l.slice()
          };
          else if (md == 'except') k.allowed = {
            exc: l.slice()
          };
          else if (md == 'add') {
            if (k.allowed) k.allowed.inc ? k.allowed.inc = [...new Set(k.allowed.inc.concat(l))].sort((a, b) => a - b) : k.allowed.exc = k.allowed.exc.filter(v => !l.includes(v))
          } else {
            if (!k.allowed) k.allowed = {
              exc: l.slice()
            };
            else if (k.allowed.inc) k.allowed.inc = k.allowed.inc.filter(v => !l.includes(v));
            else k.allowed.exc = [...new Set(k.allowed.exc.concat(l))]
          }
        })
      }
      if ((r = c.match(/^no\s+sw\w*\s+tr\w*\s+allowed\s+vlan$/i))) return each(k => {
        delete k.allowed
      });
      if ((r = c.match(/^sw\w*\s+tr\w*\s+native\s+vlan\s+(\d+)$/i))) {
        const v = +r[1];
        if (v < 1 || v > 4094) {
          say('% Invalid input detected at \'^\' marker.');
          return true
        }
        return each(k => {
          k.native = v
        })
      }
      if (/^no\s+sw\w*\s+tr\w*\s+native\s+vlan$/i.test(c)) return each(k => {
        delete k.native
      });
      if (/^sw\w*\s+tr\w*\s+enc\w*\s+dot1q$/i.test(c)) return true;
      if (/^sw\w*\s+tr\w*\s/i.test(c)) return true;
      if ((r = c.match(/^sw\w*\s+acc\w*\s+vlan\s+(\d+)$/i))) {
        const v = +r[1];
        if (v < 1 || v > 4094) {
          say('% Invalid input detected at \'^\' marker.');
          return true
        }
        const had = d.vlans && d.vlans[v] != null || v == 1;
        snap();
        vlanMake(d, v);
        if (!had) say('% Access VLAN does not exist. Creating vlan ' + v);
        ps.forEach(q => {
          const k = d.sw[q] || (d.sw[q] = {});
          k.vlan = v
        });
        return done()
      }
      if (/^no\s+sw\w*\s+acc\w*\s+vlan(\s+\d+)?$/i.test(c)) {
        snap();
        ps.forEach(q => {
          if (d.sw[q]) delete d.sw[q].vlan
        });
        return done()
      }
    }
    if (/^sh\w*\s+vlan(\s+br\w*)?$/i.test(c) && !/^sh\w*\s+vlan\s+id/i.test(c)) {
      say(showVlan(d));
      return true
    }
    if ((r = c.match(/^sh\w*\s+vlan\s+id\s+(\d+)$/i))) {
      say(showVlan(d, +r[1]));
      return true
    }
    if (/^sh\w*\s+int\w*\s+trunk$/i.test(c)) {
      const t = showTrunk(d);
      if (t) say(t);
      return true
    }
  }
  if (!m.ask && (d.t == 'sw' || d.t == 'rt') && m.m != '>' && m.m != '#' && /^name\s+\S+$/i.test(c) && m.m != 'v') return true;
  if (d.t == 'rt' && !m.ask && m.m == 'i' && m.s) {
    let r;
    if ((r = c.match(/^enc\w*\s+dot1q\s+(\d+)\s+native$/i))) {
      /* adding "native" to a sub-interface that is already set keeps its address and its number */
      const old = (d.sub || []).find(s => s.p == m.p && s.v == +r[1]);
      d.sub = (d.sub || []).filter(s => s.p != m.p || s.v != +r[1]);
      d.sub.push({ p: m.p, v: +r[1], ...(m.s != +r[1] && { n: m.s }), ip: '', mask: '', ...old, nat: true });
      m.v = +r[1];
      save();
      draw();
      return true
    }
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgVlan(d, next) {
  let t = next(d);
  if (d.t == 'sw') {
    for (let q = 0; q < ports(d); q++) {
      const c = d.sw?.[q];
      if (!c || (!c.allowed && !c.native)) continue;
      const extra_ = [c.native && ' switchport trunk native vlan ' + c.native, c.allowed && ' switchport trunk allowed vlan ' + (c.allowed.inc && !c.allowed.inc.length ? 'none' : allowedStr(c))].filter(Boolean),
        L = t.split('\n'),
        i = L.findIndex(x => x == 'interface f0/' + (q + 1));
      if (i >= 0) {
        let k = i + 1;
        while (k < L.length && L[k].startsWith(' ')) k++;
        L.splice(k, 0, ...extra_);
        t = L.join('\n')
      }
    }
  }
  if (d.t == 'rt')(d.sub || []).filter(x => x.nat).forEach(x => {
    t = t.replace(' encapsulation dot1q ' + x.v, ' encapsulation dot1q ' + x.v + ' native')
  });
  return t
}
