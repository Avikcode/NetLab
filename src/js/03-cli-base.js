function cmdCore(d, c, m, say) {
  let r;
  const done = () => {
    save();
    draw();
    return true
  };
  if (d.t == 'pc' || d.t == 'sv') {
    if (/^ipconfig\s+\/renew/i.test(c)) {
      say(dhcp(d));
      return done()
    }
    if (r = c.match(/^nslookup\s+(\S+)/i)) {
      say(resolve(d, r[1]) || 'DNS lookup failed');
      return true
    }
    return
  }
  const cfg = m.m != '>' && m.m != '#';
  if (d.t == 'sw') {
    d.sw = d.sw || {};
    if ((r = c.match(/^int\w*\s+f\D*0\/(\d+)$/i)) && cfg && r[1] > 0 && r[1] <= 24) {
      m.m = 'i';
      m.p = r[1] - 1;
      return true
    }
    if (/^vlan\s+\d+$/i.test(c) && cfg) return true;
    if ((r = c.match(/^sw\w*\s+mo\w*\s+(access|trunk)$/i)) && m.m == 'i') {
      snap();
      d.sw[m.p] = {
        ...d.sw[m.p],
        mode: r[1].toLowerCase()
      };
      return done()
    }
    if ((r = c.match(/^sw\w*\s+acc\w*\s+vlan\s+(\d+)$/i)) && m.m == 'i') {
      snap();
      d.sw[m.p] = {
        ...d.sw[m.p],
        vlan: +r[1]
      };
      return done()
    }
    if (/^sh\w*\s+(vlan|int)/i.test(c)) {
      say([...Array(24).keys()].map(p => `f0/${p+1}  ${d.sw[p]?.mode=='trunk'?'trunk':'vlan '+(d.sw[p]?.vlan||1)}  ${linked(d,p)?'up':'down'}`).join('\n'));
      return true
    }
    if (/^(help|\?)$/.test(c)) {
      say('en, conf t, int f0/1, switchport mode access|trunk,\nswitchport access vlan N, sh vlan br');
      return true
    }
    if (/^(ip|sh|ping|int|router)\b/i.test(c)) {
      say('% Invalid input detected at \'^\' marker.');
      return true
    }
    return
  }
  if ((r = c.match(/^int\w*\s+g\D*(?:0\/)+(\d)(\.\d+)?$/i)) && cfg && r[1] < ports(d)) {
    m.m = 'i';
    m.p = +r[1];
    m.s = r[2] ? +r[2].slice(1) : 0;
    /* the VLAN of this sub-interface (not of the one that was open before) */
    m.v = m.s ? (d.sub || []).find(s => s.p == m.p && (s.n ?? s.v) == m.s)?.v ?? m.s : undefined;
    return true
  }
  if ((r = c.match(/^enc\w*\s+dot1q\s+(\d+)$/i)) && m.m == 'i' && m.s) {
    d.sub = (d.sub || []).filter(s => s.p != m.p || s.v != +r[1]);
    d.sub.push({
      p: m.p,
      v: +r[1],
      ...(m.s != +r[1] && { n: m.s }),
      ip: '',
      mask: ''
    });
    m.v = +r[1];
    return done()
  }
  if ((r = c.match(/^ip\s+add\w*\s+(\S+)\s+(\S+)$/i)) && m.m == 'i' && m.s) {
    const s = d.sub?.find(s => s.p == m.p && s.v == m.v);
    if (!s || num(r[1]) == null || num(r[2]) == null) say('% Set encapsulation dot1q first / invalid address');
    else {
      s.ip = r[1];
      s.mask = r[2]
    }
    return done()
  }
  if ((r = c.match(/^ip\s+dhcp\s+pool\s+(\S+)$/i)) && cfg) {
    d.pools = d.pools || [];
    m.pool = d.pools.findIndex(q => q.name == r[1]);
    if (m.pool < 0) m.pool = d.pools.push({
      name: r[1]
    }) - 1;
    m.m = 'd';
    return done()
  }
  if (m.m == 'd') {
    const q = d.pools[m.pool];
    if (r = c.match(/^net\w*\s+(\S+)\s+(\S+)$/i)) {
      q.net = r[1];
      q.mask = r[2];
      return done()
    }
    if (r = c.match(/^def\S*\s+(\S+)$/i)) {
      q.gw = r[1];
      return done()
    }
    if (r = c.match(/^dns\S*\s+(\S+)$/i)) {
      q.dns = r[1];
      return done()
    }
  }
  if (m.m == 'r' && /^net/i.test(c)) return true
}
const WORDS = 'enable configure terminal interface gigabitethernet fastethernet address route shutdown show brief switchport mode access trunk vlan dhcp pool network default-router dns-server router ospf encapsulation dot1q exit end ping ipconfig nslookup'.split(' ');
