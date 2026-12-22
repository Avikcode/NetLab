/* ===== Spanning tree per VLAN (PVST+/Rapid-PVST), PortFast, BPDU Guard ===== */
const stpPrio = (d, v) => d.pv?.[v] ?? d.prio ?? 32768;

function stpCarries(l, v) {
  return ends(l).every(([d, p]) => {
    const c = d.sw?.[p] || {};
    if (c.off || c.routed) return false;
    return c.mode == 'trunk' ? (alw(c, v) && vOK(d, v)) : ((c.vlan || 1) == v && vOK(d, v))
  })
}

function stpVlans(d) {
  const t = new Set();
  for (let q = 0; q < ports(d); q++) {
    const c = d.sw?.[q] || {};
    if (!linked(d, q) || c.off || c.routed) continue;
    if (c.mode == 'trunk') vlanIds(d).filter(v => alw(c, v)).forEach(v => t.add(v));
    else t.add(c.vlan || 1)
  }
  return [...t].filter(v => vOK(d, v)).sort((a, b) => a - b)
}

function stpCalc(v) {
  const sw = S.d.filter(d => d.t == 'sw' && stpVlans(d).includes(v)),
    ids = new Set(sw.map(d => d.id)),
    key = d => (stpPrio(d, v) + v) * 1e6 + d.id;
  const links = S.l.filter(l => ends(l).every(([d]) => d.t == 'sw' && ids.has(d.id)) && stpCarries(l, v)),
    grp = l => bundle(l) || 'L' + S.l.indexOf(l),
    sg = new Set(),
    rep = [];
  links.forEach(l => {
    const g = grp(l);
    if (!sg.has(g)) {
      sg.add(g);
      rep.push(l)
    }
  });
  const adj = {};
  rep.forEach(l => ends(l).forEach(([d, q], i) => {
    const [n, nq] = ends(l)[1 - i];
    (adj[d.id] = adj[d.id] || []).push({
      l,
      d,
      p: q,
      n,
      np: nq
    })
  }));
  const comp = {},
    roots = [];
  sw.slice().sort((a, b) => key(a) - key(b)).forEach(r => {
    if (comp[r.id] != null) return;
    roots.push(r);
    const q = [r];
    comp[r.id] = r.id;
    while (q.length) {
      const u = q.shift();
      (adj[u.id] || []).forEach(e => {
        if (comp[e.n.id] == null) {
          comp[e.n.id] = r.id;
          q.push(e.n)
        }
      })
    }
  });
  const C = 19,
    dist = {};
  sw.forEach(d => dist[d.id] = Infinity);
  roots.forEach(r => dist[r.id] = 0);
  const pc = (d, p) => d.sw?.[p]?.stpCost ?? C;
  for (let i = 0; i <= sw.length; i++) sw.forEach(d => (adj[d.id] || []).forEach(e => {
    if (dist[e.n.id] + pc(d, e.p) < dist[d.id]) dist[d.id] = dist[e.n.id] + pc(d, e.p)
  }));
  const rp = {};
  sw.forEach(d => {
    if (!dist[d.id] || dist[d.id] == Infinity) return;
    const c = (adj[d.id] || []).filter(e => dist[e.n.id] + pc(d, e.p) == dist[d.id]).sort((x, y) => key(x.n) - key(y.n) || (x.n.sw?.[x.np]?.stpPrio ?? 128) - (y.n.sw?.[y.np]?.stpPrio ?? 128) || x.np - y.np || x.p - y.p)[0];
    if (c) rp[d.id] = c
  });
  const res = {};
  rep.forEach(l => {
    const [
      [a, pa],
      [b, pb]
    ] = ends(l), rb = rp[b.id]?.l === l, ra = rp[a.id]?.l === l, A = [dist[a.id], key(a), pa], B = [dist[b.id], key(b), pb], aw = A[0] < B[0] || A[0] == B[0] && (A[1] < B[1] || A[1] == B[1] && A[2] < B[2]);
    const put = (d, q, role) => {
      links.filter(x => grp(x) == grp(l)).forEach(x => ends(x).forEach(([dd, qq]) => {
        if (dd === d) res[dd.id + ':' + qq] = {
          role,
          st: role == 'Altn' ? 'BLK' : 'FWD'
        }
      }))
    };
    if (aw) {
      put(a, pa, 'Desg');
      put(b, pb, rb ? 'Root' : 'Altn')
    } else {
      put(b, pb, 'Desg');
      put(a, pa, ra ? 'Root' : 'Altn')
    }
  });
  return {
    v,
    sw,
    key,
    dist,
    roots,
    comp,
    rp,
    res
  }
}

function stpRows(d, v, T) {
  const rows = [];
  for (let q = 0; q < ports(d); q++) {
    const c = d.sw?.[q] || {};
    if (!linked(d, q) || c.off || c.routed) continue;
    if (c.mode == 'trunk' ? !(alw(c, v) && vOK(d, v)) : (c.vlan || 1) != v) continue;
    const r = T.res[d.id + ':' + q] || {
        role: 'Desg',
        st: 'FWD'
      },
      pf = c.pf || (d.pfDef && c.mode != 'trunk');
    rows.push({
      q,
      role: r.role,
      st: r.st,
      edge: !!pf
    })
  }
  return rows
}

function showStp(d, v) {
  const T = stpCalc(v);
  if (!T.sw.includes(d)) return '';
  const root = dev(T.comp[d.id]),
    isRoot = root === d,
    bp = stpPrio(d, v),
    rows = stpRows(d, v, T),
    rp = T.rp[d.id];
  const o = ['VLAN' + String(v).padStart(4, '0'), '  Spanning tree enabled protocol ' + (d.stpMode == 'rapid-pvst' ? 'rstp' : 'ieee'), '  Root ID    Priority    ' + (stpPrio(root, v) + v), '             Address     ' + macOf(root, 0)];
  if (isRoot) o.push('             This bridge is the root');
  else {
    o.push('             Cost        ' + T.dist[d.id]);
    if (rp) o.push('             Port        ' + (rp.p + 1) + '(FastEthernet0/' + (rp.p + 1) + ')')
  }
  o.push('             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec', '', '  Bridge ID  Priority    ' + (bp + v) + '  (priority ' + bp + ' sys-id-ext ' + v + ')', '             Address     ' + macOf(d, 0), '             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec', '             Aging Time  300 sec', '', 'Interface           Role Sts Cost      Prio.Nbr Type', '------------------- ---- --- --------- -------- --------------------------------');
  rows.forEach(r => o.push(('Fa0/' + (r.q + 1)).padEnd(20) + r.role.padEnd(5) + r.st.padEnd(4) + String(d.sw?.[r.q]?.stpCost ?? 19).padEnd(10) + ((d.sw?.[r.q]?.stpPrio ?? 128) + '.' + (r.q + 1)).padEnd(9) + 'P2p' + (r.edge ? ' Edge' : '')));
  return o.join('\n')
}

function showStpAll(d) {
  return stpVlans(d).map(v => showStp(d, v)).filter(Boolean).join('\n\n')
}

function showStpSum(d) {
  const vs = stpVlans(d),
    root = [],
    tot = [0, 0, 0, 0, 0];
  const lines = vs.map(v => {
    const T = stpCalc(v),
      rows = stpRows(d, v, T);
    if (T.comp[d.id] == d.id) root.push('VLAN' + String(v).padStart(4, '0'));
    const b = rows.filter(r => r.st == 'BLK').length,
      f = rows.length - b;
    tot[0] += b;
    tot[3] += f;
    tot[4] += rows.length;
    return ('VLAN' + String(v).padStart(4, '0')).padEnd(23) + String(b).padStart(8) + ' ' + '0'.padStart(9) + ' ' + '0'.padStart(8) + ' ' + String(f).padStart(10) + ' ' + String(rows.length).padStart(10)
  });
  return ['Switch is in ' + (d.stpMode || 'pvst') + ' mode', 'Root bridge for: ' + (root.join(', ') || 'none'), 'Extended system ID           is enabled', 'Portfast Default             is ' + (d.pfDef ? 'enabled' : 'disabled'), 'PortFast BPDU Guard Default  is ' + (d.bgDef ? 'enabled' : 'disabled'), 'Portfast BPDU Filter Default is disabled', 'Loopguard Default            is disabled', 'EtherChannel misconfig guard is enabled', 'UplinkFast                   is disabled', 'BackboneFast                 is disabled', 'Configured Pathcost method used is short', '', 'Name                   Blocking Listening Learning Forwarding STP Active', '---------------------- -------- --------- -------- ---------- ----------', ...lines, '---------------------- -------- --------- -------- ---------- ----------', (vs.length + ' vlans').padEnd(23) + String(tot[0]).padStart(8) + ' ' + '0'.padStart(9) + ' ' + '0'.padStart(8) + ' ' + String(tot[3]).padStart(10) + ' ' + String(tot[4]).padStart(10)].join('\n')
}

function stpGuardScan() {
  let ch = false;
  S.d.forEach(d => {
    if (d.t != 'sw') return;
    for (let q = 0; q < ports(d); q++) {
      const c = d.sw?.[q];
      if (!c || c.off) continue;
      const pf = c.pf || (d.pfDef && c.mode != 'trunk'),
        bg = c.bg == 'enable' || (c.bg != 'disable' && d.bgDef && pf);
      if (!bg) continue;
      const l = S.l.find(l => l.a == d.id && l.ap == q || l.b == d.id && l.bp == q);
      if (!l) continue;
      const [o, oq] = l.a == d.id ? [dev(l.b), l.bp] : [dev(l.a), l.ap];
      if (o.t == 'sw' && !o.sw?.[oq]?.off) {
        c.off = true;
        c.err = 'bpduguard';
        ch = true;
        const n = 'Fa0/' + (q + 1);
        out(d, '\n*Mar  1 00:0' + (1 + (q % 9)) + ':1' + (q % 10) + '.' + (100 + q) + ': %SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port ' + n + ' with BPDU Guard enabled. Disabling port.\n*Mar  1 00:0' + (1 + (q % 9)) + ':1' + (q % 10) + '.' + (101 + q) + ': %PM-4-ERR_DISABLE: bpduguard error detected on ' + n + ', putting ' + n + ' in err-disable state\n')
      }
    }
  });
  if (ch) save();
  return ch
}
const CM2 = [
  ['spanning-tree', 'vlan', '*', 'root', '*'],
  ['spanning-tree', 'portfast', 'default'],
  ['spanning-tree', 'portfast', 'bpduguard', 'default'],
  ['spanning-tree', 'bpduguard', '*'],
  ['spanning-tree', 'guard', '*'],
  ['spanning-tree', 'portfast', 'trunk'],
  ['show', 'spanning-tree', 'vlan', '*'],
  ['show', 'spanning-tree', 'summary'],
  ['no', 'spanning-tree', '*'],
  ['spanning-tree', 'mode', '*'],
  ['spanning-tree', 'portfast']
];
CMDS.push(...CM2);
[
  ['spanning-tree', 'mode', '*'],
  ['spanning-tree', 'portfast']
].forEach(x => {
  const i = NOOP.findIndex(q => q.join(' ') == x.join(' '));
  if (i >= 0) NOOP.splice(i, 1)
});
/* layer of extra() - priority order: 90-layers.js */
function cmdPvst(d, c, m, say, next) {
  if (d.t == 'sw' && !m.ask) {
    const cfg = m.m != '>' && m.m != '#',
      done = () => {
        save();
        draw();
        return true
      };
    let r;
    if (cfg && m.m == 'c' || cfg && m.m == 'i' && /^(no\s+)?spanning-tree\s+(mode|vlan|portfast\s+(default|bpduguard))/i.test(c)) {
      if ((r = c.match(/^spanning-tree\s+vlan\s+(\S+)\s+priority\s+(\d+)$/i))) {
        const l = parseVl(r[1]),
          n = +r[2];
        if (!l) {
          say('% Invalid input detected (VLAN list)');
          return true
        }
        if (n % 4096 || n > 61440) {
          say('% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440');
          return true
        }
        snap();
        d.pv = d.pv || {};
        l.forEach(v => d.pv[v] = n);
        return done()
      }
      if ((r = c.match(/^spanning-tree\s+vlan\s+(\S+)\s+root\s+(primary|secondary)(?:\s+diameter\s+\d+)?$/i))) {
        const l = parseVl(r[1]);
        if (!l) {
          say('% Invalid input detected (VLAN list)');
          return true
        }
        snap();
        d.pv = d.pv || {};
        l.forEach(v => {
          if (r[2] == 'secondary') {
            d.pv[v] = 28672;
            return
          }
          const sv = d.pv[v];
          delete d.pv[v];
          const T = stpCalc(v),
            root = dev(T.comp[d.id] ?? d.id);
          let n = 24576;
          if (root && root !== d) {
            const rp = stpPrio(root, v);
            n = rp > 24576 ? 24576 : Math.max(0, rp - 4096)
          }
          d.pv[v] = n
        });
        return done()
      }
      if ((r = c.match(/^spanning-tree\s+mode\s+(pvst|rapid-pvst|mst)$/i))) {
        d.stpMode = r[1].toLowerCase();
        return done()
      }
      if (/^spanning-tree\s+portfast\s+default$/i.test(c) && m.m == 'c') {
        d.pfDef = true;
        return done()
      }
      if (/^no\s+spanning-tree\s+portfast\s+default$/i.test(c)) {
        delete d.pfDef;
        return done()
      }
      if (/^spanning-tree\s+portfast\s+bpduguard\s+default$/i.test(c) && m.m == 'c') {
        d.bgDef = true;
        return done()
      }
      if (/^no\s+spanning-tree\s+portfast\s+bpduguard\s+default$/i.test(c)) {
        delete d.bgDef;
        return done()
      }
      if ((r = c.match(/^no\s+spanning-tree\s+vlan\s+(\S+)(?:\s+(?:priority|root)(?:\s+\S+)*)?$/i))) {
        const l = parseVl(r[1]);
        if (l) {
          snap();
          l.forEach(v => {
            if (d.pv) delete d.pv[v]
          });
          return done()
        }
      }
    }
    if (cfg && m.m == 'i') {
      const ps = m.range ? m.range : [m.p],
        each = f => {
          snap();
          ps.forEach(q => {
            d.sw = d.sw || {};
            f(d.sw[q] || (d.sw[q] = {}), q)
          });
          return done()
        };
      if (/^spanning-tree\s+portfast(\s+trunk)?$/i.test(c)) {
        say('%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION\n\n%Portfast has been configured on FastEthernet0/' + (ps[0] + 1) + ' but will only\n have effect when the interface is in a non-trunking mode.');
        return each(k => {
          k.pf = true
        })
      }
      if (/^no\s+spanning-tree\s+portfast$/i.test(c)) return each(k => {
        delete k.pf
      });
      if ((r = c.match(/^spanning-tree\s+bpduguard\s+(enable|disable)$/i))) return each(k => {
        k.bg = r[1].toLowerCase()
      });
      if (/^no\s+spanning-tree\s+bpduguard(\s+enable)?$/i.test(c)) return each(k => {
        delete k.bg
      });
      if (/^spanning-tree\s+guard\s+\S+$/i.test(c)) return true
    }
    if (/^sh\w*\s+span\S*\s+sum\w*$/i.test(c)) {
      say(showStpSum(d));
      return true
    }
    if ((r = c.match(/^sh\w*\s+span\S*\s+vlan\s+(\d+)$/i))) {
      const t = showStp(d, +r[1]);
      say(t || 'No spanning tree instance exists for VLAN' + String(+r[1]).padStart(4, '0'));
      return true
    }
    if (/^sh\w*\s+span\S*$/i.test(c)) {
      const t = showStpAll(d);
      say(t || 'No spanning tree instance exists.');
      return true
    }
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgPvst(d, next) {
  let t = next(d);
  if (d.t != 'sw') return t;
  const L = t.split('\n'),
    g = [];
  if (d.stpMode && d.stpMode != 'pvst') g.push('spanning-tree mode ' + d.stpMode);
  if (d.pfDef) g.push('spanning-tree portfast default');
  if (d.bgDef) g.push('spanning-tree portfast bpduguard default');
  Object.keys(d.pv || {}).sort((a, b) => a - b).forEach(v => g.push('spanning-tree vlan ' + v + ' priority ' + d.pv[v]));
  if (d.prio && !d.pv) g.push('spanning-tree vlan 1 priority ' + d.prio);
  for (let q = 0; q < ports(d); q++) {
    const c = d.sw?.[q];
    if (!c || (!c.pf && !c.bg)) continue;
    const ex = [c.pf && ' spanning-tree portfast', c.bg && ' spanning-tree bpduguard ' + c.bg].filter(Boolean),
      i = L.findIndex(x => x == 'interface f0/' + (q + 1));
    if (i >= 0) {
      let k = i + 1;
      while (k < L.length && L[k].startsWith(' ')) k++;
      L.splice(k, 0, ...ex)
    }
  }
  if (g.length) L.splice(1, 0, ...g);
  return L.join('\n')
}
const drawSG = draw;
draw = function() {
  stpGuardScan();
  drawSG.apply(this, arguments);
  try {
    stpLights()
  } catch (e) {}
};

function stpLights() {
  const g = document.querySelector('#net>g');
  if (!g || S.d.filter(d => d.t == 'sw').length < 2) return;
  const blk = new Set(),
    seen = new Set(),
    vl = new Set();
  S.d.filter(d => d.t == 'sw').forEach(d => stpVlans(d).forEach(v => vl.add(v)));
  vl.forEach(v => {
    const T = stpCalc(v);
    Object.entries(T.res).forEach(([k, r]) => {
      seen.add(k + '|' + v);
      if (r.st == 'BLK') blk.add(k + '|' + v)
    })
  });
  const cs = [...g.querySelectorAll(':scope>circle[r="5"]')];
  if (cs.length != S.l.length * 2) return;
  S.l.forEach((l, i) => [
    [l.a, l.ap],
    [l.b, l.bp]
  ].forEach(([id, q], j) => {
    const k = id + ':' + q;
    let any = false,
      all = true;
    vl.forEach(v => {
      if (seen.has(k + '|' + v)) {
        any = true;
        if (!blk.has(k + '|' + v)) all = false
      }
    });
    if (any && all && cs[2 * i + j].getAttribute('fill') == '#27b35a') cs[2 * i + j].setAttribute('fill', '#f0b429')
  }))
}
