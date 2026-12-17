/* ===== OSPF: DR/BDR election, priority, timers, bandwidth-based cost, show commands ===== */
const ohello = (r, p) => r.ohello?.[p] ?? 10,
  odead = (r, p) => r.odead?.[p] ?? 4 * ohello(r, p);

function ospfTimersOK(r, rp, x, xp) {
  return ohello(r, rp) == ohello(x, xp) && odead(r, rp) == odead(x, xp)
}

function ocostOf(r, p) {
  return r.ocost?.[p] ?? Math.max(1, Math.floor((r.refbw ?? 100) * 1000 / (r.bw?.[p] ?? 1000000)))
}
const oprioOf = (r, p) => r.oprio?.[p] ?? 1;

function ridOf(r) {
  if (r.rid) return r.rid;
  let b = null;
  const lo = ips(r).filter(f => isLo(f.p));
  (lo.length ? lo : ips(r)).forEach(f => {
    if (b == null || num(f.ip) > num(b)) b = f.ip
  });
  return b || '0.0.0.0'
}

function ospfSegs() {
  const segs = [],
    seen = new Set();
  S.d.filter(r => r.t == 'rt' && r.ospf).forEach(r => ips(r).forEach(f => {
    if (typeof f.p != 'number' || area(r, f) == null || r.passive?.includes(f.p)) return;
    const k = r.id + ':' + f.p;
    if (seen.has(k)) return;
    seen.add(k);
    const mem = [{
      r,
      f,
      p: f.p
    }];
    nbrs(r).forEach(n => {
      if (n.p != f.p) return;
      const g = ips(n.r).find(g => g.ip == n.ip);
      if (g && typeof g.p == 'number') {
        seen.add(n.r.id + ':' + g.p);
        mem.push({
          r: n.r,
          f: g,
          p: g.p
        })
      }
    });
    segs.push({
      mem
    })
  }));
  return segs
}

function ospfElect(mem, cur) {
  const el = mem.filter(m => m.prio > 0).sort((a, b) => b.prio - a.prio || num(b.rid) - num(a.rid));
  let dr = cur.dr,
    bdr = cur.bdr;
  if (dr != null && !el.some(m => m.r.id == dr) && !mem.some(m => m.r.id == dr)) dr = null;
  if (dr == null) {
    if (bdr != null) {
      dr = bdr;
      bdr = null
    } else if (el.length) dr = el[0].r.id
  }
  if (bdr == null || bdr == dr) {
    const c = el.find(m => m.r.id != dr);
    bdr = c ? c.r.id : null
  }
  return {
    dr,
    bdr
  }
}

function ospfSync() {
  if (!S.d.some(r => r.t == 'rt' && r.ospf)) {
    if (S.odr) S.odr = null;
    return
  }
  S.odr = S.odr || {};
  const live = new Set();
  ospfSegs().forEach(sg => {
    sg.mem.forEach(m => {
      m.prio = oprioOf(m.r, m.p);
      m.rid = ridOf(m.r)
    });
    const ks = sg.mem.map(m => m.r.id + ':' + m.p);
    ks.forEach(k => live.add(k));
    if (sg.mem.length < 2 || sg.mem.every(m => m.r.onet?.[m.p] == 'point-to-point')) {
      ks.forEach(k => S.odr[k] = {
        dr: null,
        bdr: null
      });
      return
    }
    const ids = new Set(sg.mem.map(m => m.r.id)),
      st = ks.map(k => S.odr[k]).find(x => x && (x.dr != null || x.bdr != null)),
      cur = {
        dr: st && ids.has(st.dr) ? st.dr : null,
        bdr: st && ids.has(st.bdr) ? st.bdr : null
      },
      nv = ospfElect(sg.mem, cur);
    ks.forEach(k => S.odr[k] = {
      ...nv
    })
  });
  Object.keys(S.odr).forEach(k => {
    if (!live.has(k)) delete S.odr[k]
  })
}

function ospfNbrRows(d) {
  ospfSync();
  return nbrs(d).map(n => {
    const x = n.r,
      g = ips(x).find(g => g.ip == n.ip),
      xp = g ? g.p : 0,
      st = S.odr?.[d.id + ':' + n.p] || {},
      p2p = d.onet?.[n.p] == 'point-to-point';
    let state;
    if (p2p) state = 'FULL/  -';
    else {
      const full = d.id == st.dr || d.id == st.bdr || x.id == st.dr || x.id == st.bdr;
      state = (full ? 'FULL' : '2WAY') + '/' + (x.id == st.dr ? 'DR' : x.id == st.bdr ? 'BDR' : 'DROTHER')
    }
    return {
      rid: ridOf(x),
      pri: oprioOf(x, xp),
      state,
      ip: n.ip,
      p: n.p,
      x,
      full: /^FULL/.test(state)
    }
  }).sort((a, b) => num(a.rid) - num(b.rid))
}

function showOspfNbr(d) {
  const rows = ospfNbrRows(d);
  if (!rows.length) return '';
  return ['Neighbor ID     Pri   State           Dead Time   Address         Interface', ...rows.map(r => r.rid.padEnd(16) + String(r.pri).padStart(3) + '   ' + r.state.padEnd(16) + ('00:00:3' + (1 + r.x.id % 9)).padEnd(12) + r.ip.padEnd(16) + ifLong(d, r.p))].join('\n')
}
const maskLen = m => {
  let n = num(m) >>> 0,
    c = 0;
  while (n & 0x80000000) {
    c++;
    n = (n << 1) >>> 0
  }
  return c
};

function ospfIfRows(d) {
  ospfSync();
  return ips(d).filter(f => typeof f.p == 'number' && area(d, f) != null).map(f => {
    const nb = nbrs(d).filter(n => n.p == f.p),
      st = S.odr?.[d.id + ':' + f.p] || {},
      rows = ospfNbrRows(d).filter(r => r.p == f.p),
      p2p = d.onet?.[f.p] == 'point-to-point',
      pass = d.passive?.includes(f.p);
    const state = p2p ? 'P2P' : pass ? 'DROTH' : st.dr == d.id ? 'DR' : st.bdr == d.id ? 'BDR' : (oprioOf(d, f.p) == 0 && !nb.length ? 'DROTH' : nb.length ? 'DROTH' : 'DR');
    return {
      f,
      nb,
      st,
      rows,
      p2p,
      state,
      cost: ocostOf(d, f.p),
      area: area(d, f)
    }
  })
}

function showOspfIfBrief(d) {
  const L = ['Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C'];
  ospfIfRows(d).forEach(r => L.push(pname(d, r.f.p).replace(/^g/, 'Gi').padEnd(13) + '1'.padEnd(6) + String(r.area).padEnd(16) + (r.f.ip + '/' + maskLen(r.f.mask)).padEnd(19) + String(r.cost).padEnd(6) + r.state.padEnd(6) + r.nb.length + '/' + r.rows.filter(x => x.full).length));
  return L.join('\n')
}

function showOspfIf(d, only) {
  const o = [];
  ospfIfRows(d).filter(r => !only || pname(d, r.f.p).toLowerCase() == only).forEach(r => {
    const dr = r.st.dr != null ? dev(r.st.dr) : null,
      bd = r.st.bdr != null ? dev(r.st.bdr) : null,
      ipOf = (x, p) => x ? (ips(x).find(g => g.p == p)?.ip || ridOf(x)) : '',
      drIf = dr ? ips(dr).find(g => r.rows.some(q => q.x == dr && q.ip == g.ip) || dr == d && g.p == r.f.p) : null,
      bdIf = bd ? ips(bd).find(g => r.rows.some(q => q.x == bd && q.ip == g.ip) || bd == d && g.p == r.f.p) : null;
    o.push(ifLong(d, r.f.p) + ' is up, line protocol is up', '  Internet Address ' + r.f.ip + '/' + maskLen(r.f.mask) + ', Area ' + r.area, '  Process ID 1, Router ID ' + ridOf(d) + ', Network Type ' + (r.p2p ? 'POINT_TO_POINT' : 'BROADCAST') + ', Cost: ' + r.cost, '  Transmit Delay is 1 sec, State ' + (r.state == 'DROTH' ? 'DROTHER' : r.state) + ', Priority ' + oprioOf(d, r.f.p));
    if (!r.p2p) {
      if (dr) o.push('  Designated Router (ID) ' + ridOf(dr) + ', Interface address ' + (drIf ? drIf.ip : ''));
      if (bd) o.push('  Backup Designated router (ID) ' + ridOf(bd) + ', Interface address ' + (bdIf ? bdIf.ip : ''))
    }
    o.push('  Timer intervals configured, Hello ' + ohello(d, r.f.p) + ', Dead ' + odead(d, r.f.p) + ', Wait ' + odead(d, r.f.p) + ', Retransmit 5', '  Neighbor Count is ' + r.nb.length + ', Adjacent neighbor count is ' + r.rows.filter(x => x.full).length, '')
  });
  return o.join('\n').trim()
}
CMDS.push(['show', 'ip', 'ospf', 'interface'], ['show', 'ip', 'ospf', 'interface', '*'], ['show', 'ip', 'ospf', 'interface', 'brief'], ['clear', 'ip', 'ospf', 'process'], ['clear', 'ip', 'ospf', '*'], ['auto-cost', 'reference-bandwidth', '*'], ['no', 'auto-cost', 'reference-bandwidth'], ['ip', 'ospf', 'hello-interval', '*'], ['ip', 'ospf', 'dead-interval', '*'], ['ip', 'ospf', 'network', '*'], ['ip', 'ospf', 'priority', '*'], ['bandwidth', '*'], ['no', 'bandwidth'], ['no', 'ip', 'ospf', '*']);
for (let i = NOOP.length - 1; i >= 0; i--)
  if (/^(bandwidth|ip ospf priority)/.test(NOOP[i].join(' '))) NOOP.splice(i, 1);
/* layer of extra() - priority order: 90-layers.js */
function cmdOspfDr(d, c, m, say, next) {
  if (d.t == 'rt' && !m.ask) {
    const cfg = m.m != '>' && m.m != '#',
      done = () => {
        save();
        draw();
        return true
      };
    let r;
    if (/^sh\w*\s+ip\s+ospf\s+nei/i.test(c)) {
      const t = showOspfNbr(d);
      say(t || 'Neighbor ID     Pri   State           Dead Time   Address         Interface');
      return true
    }
    if (/^sh\w*\s+ip\s+ospf\s+int\w*\s+br\w*$/i.test(c)) {
      say(showOspfIfBrief(d));
      return true
    }
    if ((r = c.match(/^sh\w*\s+ip\s+ospf\s+int\w*(?:\s+(\S+))?$/i))) {
      const nm = r[1] ? r[1].toLowerCase().replace(/^gigabitethernet/, 'g').replace(/^gi/, 'g') : null;
      say(showOspfIf(d, nm) || '');
      return true
    }
    if (/^clear\s+ip\s+ospf(\s+process)?(\s+\d+)?$/i.test(c) && m.m == '#') {
      if (S.odr)
        for (const k in S.odr) {
          const [id] = k.split(':');
          if (+id == d.id) {
            const v = S.odr[k];
            if (v.dr == d.id) v.dr = null;
            if (v.bdr == d.id) v.bdr = null
          } else {
            const v = S.odr[k];
            if (v.dr == d.id) v.dr = null;
            if (v.bdr == d.id) v.bdr = null
          }
        }
      ospfSync();
      return done()
    }
    if (cfg && m.m == 'r' && (r = c.match(/^auto-cost\s+reference-bandwidth\s+(\d+)$/i))) {
      const v = +r[1];
      if (v < 1 || v > 4294967) {
        say('% Invalid input');
        return true
      }
      snap();
      d.refbw = v;
      say('% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.');
      return done()
    }
    if (cfg && m.m == 'r' && /^no\s+auto-cost\s+reference-bandwidth/i.test(c)) {
      snap();
      delete d.refbw;
      return done()
    }
    if (cfg && m.m == 'i' && !m.s) {
      const q = m.p,
        set = (k, v) => {
          snap();
          d[k] = d[k] || {};
          d[k][q] = v;
          return done()
        },
        del = k => {
          snap();
          if (d[k]) delete d[k][q];
          return done()
        };
      if ((r = c.match(/^ip\s+ospf\s+priority\s+(\d+)$/i))) {
        if (+r[1] > 255) {
          say('% Invalid input');
          return true
        }
        return set('oprio', +r[1])
      }
      if ((r = c.match(/^ip\s+ospf\s+hello-interval\s+(\d+)$/i))) {
        if (+r[1] < 1 || +r[1] > 65535) {
          say('% Invalid input');
          return true
        }
        return set('ohello', +r[1])
      }
      if ((r = c.match(/^ip\s+ospf\s+dead-interval\s+(\d+)$/i))) {
        if (+r[1] < 1 || +r[1] > 65535) {
          say('% Invalid input');
          return true
        }
        return set('odead', +r[1])
      }
      if ((r = c.match(/^ip\s+ospf\s+network\s+(point-to-point|broadcast)$/i))) return r[1].toLowerCase() == 'broadcast' ? del('onet') : set('onet', 'point-to-point');
      if ((r = c.match(/^bandwidth\s+(\d+)$/i))) {
        if (+r[1] < 1 || +r[1] > 10000000) {
          say('% Invalid input');
          return true
        }
        return set('bw', +r[1])
      }
      if (/^no\s+bandwidth(\s+\d+)?$/i.test(c)) return del('bw');
      if (/^no\s+ip\s+ospf\s+priority/i.test(c)) return del('oprio');
      if (/^no\s+ip\s+ospf\s+hello-interval/i.test(c)) return del('ohello');
      if (/^no\s+ip\s+ospf\s+dead-interval/i.test(c)) return del('odead');
      if (/^no\s+ip\s+ospf\s+network/i.test(c)) return del('onet');
      if (/^no\s+ip\s+ospf\s+cost/i.test(c)) return del('ocost')
    }
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgOspfDr(d, next) {
  let t = next(d);
  if (d.t == 'rt') {
    const L = t.split('\n'),
      add = [];
    for (let q = 0; q < ports(d); q++) {
      const ex = [d.bw?.[q] != null && ' bandwidth ' + d.bw[q], d.oprio?.[q] != null && ' ip ospf priority ' + d.oprio[q], d.ohello?.[q] != null && ' ip ospf hello-interval ' + d.ohello[q], d.odead?.[q] != null && ' ip ospf dead-interval ' + d.odead[q], d.onet?.[q] && ' ip ospf network ' + d.onet[q]].filter(Boolean);
      if (ex.length) add.push('interface ' + pname(d, q), ...ex)
    }
    const i = L.findIndex(x => /^router ospf/.test(x));
    if (d.refbw && i >= 0) L.splice(i + 1, 0, ' auto-cost reference-bandwidth ' + d.refbw);
    t = L.concat(add).join('\n')
  }
  return mergeIfaces(t)
}

function mergeIfaces(t) {
  const L = t.split('\n'),
    blocks = [];
  L.forEach(l => {
    if (l.startsWith(' ') && blocks.length) blocks.at(-1).body.push(l);
    else blocks.push({
      h: l,
      body: []
    })
  });
  const seen = {},
    out = [];
  blocks.forEach(b => {
    if (/^interface /.test(b.h)) {
      if (seen[b.h]) {
        b.body.forEach(x => {
          if (!seen[b.h].body.includes(x)) seen[b.h].body.push(x)
        });
        return
      }
      seen[b.h] = b
    }
    out.push(b)
  });
  return out.map(b => [b.h, ...b.body].join('\n')).join('\n')
}
const drawOS = draw;
draw = function() {
  try {
    ospfSync()
  } catch (e) {}
  drawOS.apply(this, arguments)
};
