/* step 3: L3 switch, STP, EtherChannel */
WORDS.push('routing', 'spanning-tree', 'priority', 'channel-group', 'etherchannel', 'summary', 'active', 'passive', 'desirable', 'auto');
const ends = l => [
  [dev(l.a), l.ap],
  [dev(l.b), l.bp]
];

function bundle(l) {
  const [
    [a, p],
    [b, q]
  ] = ends(l), x = a.sw?.[p]?.ch, y = b.sw?.[q]?.ch;
  if (!x || !y) return;
  const m = [x.mode, y.mode].sort().join();
  return ['on,on', 'active,active', 'active,passive', 'auto,desirable', 'desirable,desirable'].includes(m) ? [a.id + ':' + x.n, b.id + ':' + y.n].sort().join('-') : undefined
}

function stp() {
  const sw = S.d.filter(d => d.t == 'sw'),
    links = S.l.filter(l => ends(l).every(([d, p]) => d.t == 'sw' && !d.sw?.[p]?.off)),
    key = d => (d.prio ?? 32768) * 1e6 + d.id,
    dist = {},
    res = {};
  sw.slice().sort((a, b) => key(a) - key(b)).forEach(root => {
    if (dist[root.id] != null) return;
    dist[root.id] = 0;
    const q = [root];
    while (q.length) {
      const u = q.shift();
      links.forEach(l => {
        const v = l.a == u.id ? l.b : l.b == u.id ? l.a : null;
        if (v != null && dist[v] == null) {
          dist[v] = dist[u.id] + 1;
          q.push(dev(v))
        }
      })
    }
  });
  const tree = new Set();
  sw.forEach(d => {
    if (!dist[d.id]) return;
    const c = links.filter(l => (l.a == d.id || l.b == d.id) && dist[l.a == d.id ? l.b : l.a] == dist[d.id] - 1).map(l => ({
      l,
      n: dev(l.a == d.id ? l.b : l.a),
      p: l.a == d.id ? l.bp : l.ap
    })).sort((x, y) => key(x.n) - key(y.n) || x.p - y.p)[0];
    if (c) {
      const g = bundle(c.l);
      links.forEach(l => {
        if (l == c.l || g && bundle(l) == g) {
          tree.add(l);
          res[d.id + ':' + (l.a == d.id ? l.ap : l.bp)] = 'Root FWD'
        }
      })
    }
  });
  links.forEach(l => {
    if (tree.has(l)) return;
    const [a, b] = ends(l).sort((x, y) => dist[x[0].id] - dist[y[0].id] || key(x[0]) - key(y[0]));
    res[b[0].id + ':' + b[1]] = 'Altn BLK'
  });
  return {
    res,
    root: d => dist[d.id] == 0
  }
}
/* layer of extra() - priority order: 90-layers.js */
function cmdL3StpEtherchannel(d, c, m, say, next) {
  if (d.t != 'sw' || m.ask) return next(d, c, m, say);
  let r;
  const done = () => {
      save();
      draw();
      return true
    },
    cfg = m.m != '>' && m.m != '#';
  d.sw = d.sw || {};
  if (/^(int|exit|end)/i.test(c)) delete m.svi;
  if ((r = c.match(/^spanning-tree\s+vlan\s+\d+\s+priority\s+(\d+)$/i)) && cfg) {
    if (+r[1] % 4096 || +r[1] > 61440) {
      say('% Priority must be a multiple of 4096');
      return true
    }
    snap();
    d.prio = +r[1];
    return done()
  }
  if (/^sh\w*\s+span/i.test(c)) {
    const t = stp();
    say('Priority ' + (d.prio ?? 32768) + (t.root(d) ? '  (This bridge is the root)' : '') + '\n' + [...Array(24).keys()].filter(p => linked(d, p) && !d.sw[p]?.off).map(p => 'f0/' + (p + 1) + '  ' + (t.res[d.id + ':' + p] || 'Desg FWD')).join('\n'));
    return true
  }
  if ((r = c.match(/^channel-group\s+(\d+)\s+mode\s+(on|active|passive|desirable|auto)$/i)) && m.m == 'i') {
    snap();
    (m.range || [m.p]).forEach(p => d.sw[p] = {
      ...d.sw[p],
      ch: {
        n: +r[1],
        mode: r[2].toLowerCase()
      }
    });
    return done()
  }
  if (/^sh\w*\s+etherch/i.test(c)) {
    say(Object.entries(d.sw).filter(([, v]) => v.ch).map(([p, v]) => {
      const l = S.l.find(l => l.a == d.id && l.ap == p || l.b == d.id && l.bp == p);
      return 'Po' + v.ch.n + '  f0/' + (+p + 1) + '  ' + v.ch.mode + '  ' + (l && bundle(l) ? '(P) bundled' : '(I) not bundled')
    }).join('\n') || '(ריק)');
    return true
  }
  if (true) {
    if (/^ip\s+routing$/i.test(c) && cfg && d.model == '3650') {
      snap();
      d.l3 = true;
      return done()
    }
    if ((r = c.match(/^int\w*\s+vlan\s*(\d+)$/i)) && cfg) {
      m.m = 'i';
      m.svi = +r[1];
      delete m.range;
      d.svi = d.svi || {};
      d.svi[m.svi] = d.svi[m.svi] || {
        ip: '',
        mask: ''
      };
      return true
    }
    if (m.svi && (r = c.match(/^ip\s+add\w*\s+(\S+)\s+(\S+)$/i))) {
      if (num(r[1]) == null || num(r[2]) == null) {
        say('% Invalid address');
        return true
      }
      snap();
      d.svi[m.svi] = {
        ip: r[1],
        mask: r[2]
      };
      return done()
    }
    if (m.svi && /^no\s+shut/i.test(c)) return true;
    if ((r = c.match(/^ip\s+route\s+(\S+)\s+(\S+)\s+(\S+)$/i)) && cfg && d.l3) {
      snap();
      d.routes.push({
        net: r[1],
        mask: r[2],
        nh: r[3]
      });
      return done()
    }
    if (/^sh\w*\s+ip\s+(ro|int)/i.test(c)) {
      say(Object.entries(d.svi || {}).map(([v, s]) => 'Vlan' + v + '  ' + (s.ip || 'unassigned') + ' ' + s.mask).concat(d.routes.map(x => 'S ' + x.net + ' ' + x.mask + ' via ' + x.nh)).join('\n') || '(ריק)');
      return true
    }
    if (r = c.match(/^ping\s+(\S+)$/i)) {
      const ok = ping(d, r[1]);
      for (let i = 0; i < 4; i++) say(ok ? 'Reply from ' + r[1] : 'Request timed out.');
      return true
    }
  }
  if (/^(help|\?)$/.test(c)) say('spanning-tree vlan 1 priority N, sh spanning-tree, channel-group 1 mode active, sh etherchannel,\n3650: ip routing, int vlan 10, ip address, ip route');
  return next(d, c, m, say)
}
