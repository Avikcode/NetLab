/* traceroute, switch management, port-channel, named ACL */
CMDS.push(['traceroute', '*'], ['ip', 'default-gateway', '*'], ['ip', 'access-list', 'standard', '*'], ['ip', 'access-list', 'extended', '*'], ['remark', '*'], ['permit', '*'], ['deny', '*']);
let TRON = null;

function trace(d, dst, say, win) {
  const src = ips(d)[0]?.ip;
  SRC = src;
  TRON = [];
  const t = route(d, dst);
  const hops = TRON;
  TRON = null;
  const row = (n, a) => win ? '  ' + n + '    <1 ms    <1 ms    <1 ms  ' + a : '  ' + n + '  ' + a + '  1 msec  1 msec  1 msec';
  say(win ? 'Tracing route to ' + dst + ' over a maximum of 30 hops:\n' : 'Type escape sequence to abort.\nTracing the route to ' + dst);
  hops.forEach(([r, p], i) => {
    const last = t && r == t && i == hops.length - 1;
    say(row(i + 1, last ? dst : r.if[p]?.ip || r.name))
  });
  if (t && !(hops.length && hops.at(-1)[0] == t)) say(row(hops.length + 1, dst));
  if (!t) say('  ' + (hops.length + 1) + '  *  *  *  Request timed out.');
  else if (win) say('\nTrace complete.')
}
/* layer of extra() - priority order: 90-layers.js */
function cmdTracerouteNamedAcl(d, c, m, say, next) {
  let r;
  if (d.t == 'pc' || d.t == 'sv') {
    if (r = c.match(/^tracert\s+(\S+)$/i)) {
      const ip = resolve(d, r[1]);
      if (!ip) say('Unable to resolve target system name ' + r[1] + '.');
      else trace(d, ip, say, true);
      return true
    }
    if (/^ipconfig\s+\/all$/i.test(c)) {
      const f = iface(d, 0);
      say('Physical Address: ' + mac(d, 0) + '\nIPv4 Address: ' + (f.ip || '-') + '\nSubnet Mask: ' + f.mask + '\nDefault Gateway: ' + (d.gw || '-') + '\nDNS Servers: ' + (d.dns || '-'));
      return true
    }
    if (/^ipconfig\s+\/release$/i.test(c)) {
      snap();
      iface(d, 0).ip = '';
      d.gw = '';
      save();
      draw();
      say('IP released');
      return true
    }
    return next(d, c, m, say)
  }
  if (m.ask || d.t != 'rt' && d.t != 'sw') return next(d, c, m, say);
  const cfg = m.m != '>' && m.m != '#';
  if (r = c.match(/^trace\w*\s+(\S+)$/i)) {
    if (num(r[1]) == null) say('% Unrecognized host or address');
    else trace(d, r[1], say, false);
    return true
  }
  if (d.t == 'sw') {
    if ((r = c.match(/^ip\s+default-gateway\s+(\S+)$/i)) && cfg) {
      if (num(r[1]) == null) {
        say('% Invalid address');
        return true
      }
      snap();
      d.gw = r[1];
      save();
      return true
    }
    if ((r = c.match(/^int\w*\s+port-channel\s*(\d+)$/i)) && cfg) {
      d.sw = d.sw || {};
      const list = Object.keys(d.sw).filter(p => d.sw[p].ch?.n == +r[1]).map(Number);
      m.m = 'i';
      delete m.svi;
      m.range = list.length ? list : undefined;
      m.p = list[0] || 0;
      if (!list.length) say('% No member ports in this channel-group yet');
      return true
    }
  }
  if (d.t == 'rt') {
    d.an = d.an || {};
    if (r = c.match(/^ip\s+access-list\s+(standard|extended)\s+(\S+)$/i)) {
      if (!cfg) return next(d, c, m, say);
      const ext = /^e/i.test(r[1]);
      if (!d.an[r[2]]) {
        let i = ext ? 100 : 1;
        while (d.acl?.[i] || Object.values(d.an).includes(String(i))) i++;
        d.an[r[2]] = String(i)
      }
      m.m = 'a';
      m.aid = d.an[r[2]];
      save();
      return true
    }
    if (m.m == 'a') {
      if (/^remark\s/i.test(c)) return true;
      if (/^(permit|deny)\s/i.test(c)) return extra(d, 'access-list ' + m.aid + ' ' + c, {
        ...m,
        m: 'c'
      }, say)
    }
    if ((r = c.match(/^ip\s+access-group\s+([a-z]\S*)\s+(in|out)$/i)) && m.m == 'i') {
      const id = d.an[r[1]];
      if (!id) {
        say('% ACL ' + r[1] + ' not defined');
        return true
      }
      return extra(d, 'ip access-group ' + id + ' ' + r[2], m, say)
    }
  }
  return next(d, c, m, say)
}
