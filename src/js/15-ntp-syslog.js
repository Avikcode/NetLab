/* step 6: NTP and syslog */
function logmsg(d, text) {
  const line = new Date().toLocaleTimeString('en-GB') + ' ' + d.name + ': ' + text;
  (d.log = d.log || []).push(line);
  const s = d.logHost && S.d.find(x => x.t == 'sv' && x.if[0]?.ip == d.logHost);
  if (s && ping(d, d.logHost))(s.log = s.log || []).push(line);
  d.log = d.log.slice(-30)
}
/* the NTP server this device is synchronized to ('local' for ntp master) */
const ntpRef = d => d.ntpMaster ? 'local' : [d.ntp, ...(d.ntps || [])].find(a => a && ping(d, a) && S.d.some(x => x.ntpMaster && ips(x).some(f => f.ip == a)));
const synced = d => !!ntpRef(d);
/* layer of extra() - priority order: 90-layers.js */
function cmdNtpSyslog(d, c, m, say, next) {
  let r;
  const cfg = m.m != '>' && m.m != '#',
    done = () => {
      save();
      return true
    };
  if (m.ask) return next(d, c, m, say);
  if (d.t == 'sv' && /^(sh\w*\s+log\w*|syslog)$/i.test(c)) {
    say((d.log || []).join('\n') || '(ריק)');
    return true
  }
  if (d.t != 'rt' && d.t != 'sw') return next(d, c, m, say);
  if (/^ntp\s+master/i.test(c) && cfg) {
    d.ntpMaster = true;
    return done()
  }
  if ((r = c.match(/^ntp\s+server\s+(\S+)$/i)) && cfg) {
    d.ntp = r[1];
    return done()
  }
  if ((r = c.match(/^logging\s+(?:host\s+)?(\d\S+)$/i)) && cfg) {
    d.logHost = r[1];
    return done()
  }
  if (/^sh\w*\s+ntp\s+(status|ass)/i.test(c)) {
    say(synced(d) ? 'Clock is synchronized, reference ' + ntpRef(d) : 'Clock is unsynchronized');
    return true
  }
  if (/^sh\w*\s+clock$/i.test(c)) {
    say((synced(d) ? '' : '*') + new Date().toLocaleString('en-GB'));
    return true
  }
  if (/^sh\w*\s+log/i.test(c)) {
    say((d.log || []).join('\n') || '(ריק)');
    return true
  }
  const out = next(d, c, m, say);
  if (m.m == 'i' && /^(no\s+)?shut(down)?$/i.test(c)) logmsg(d, '%LINK: ' + pname(d, m.p) + ' changed state to ' + (/^no/i.test(c) ? 'up' : 'administratively down'));
  return out
}
/* layer of config() - priority order: 90-layers.js */
function cfgNtpSyslog(d, next) {
  const o = [next(d)];
  if (d.uni) o.push('ipv6 unicast-routing');
  for (const p in d.v6 || {}) {
    const f = d.v6[p];
    o.push('interface ' + keyNm(d, p), ' ipv6 address ' + f.a + '/' + f.len, ...(f.area != null ? [' ipv6 ospf 1 area ' + f.area] : []))
  }(d.r6 || []).forEach(x => o.push('ipv6 route ' + x.net + '/' + x.len + ' ' + x.nh));
  if (d.ntpMaster) o.push('ntp master');
  if (d.ntp) o.push('ntp server ' + d.ntp);
  if (d.logHost) o.push('logging host ' + d.logHost);
  return o.join('\n')
}
