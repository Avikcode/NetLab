/* Tab and ? : words that the command list keeps only as a free value (interface types, ACL lines, debug, | include ...).
   helpWalk (24-review-round.js) asks tabMore() at every word, so abbreviations in the middle of the line work too.
   Like IOS, names that the user made up (ACL names, host names) are never completed. */
const TABDBG = ['all', 'arp', 'ip icmp', 'ip packet', 'ip nat', 'ip nat detailed', 'ip rip', 'ip rip events', 'ip routing', 'ip ospf adj', 'ip ospf events', 'ip ospf hello', 'ip ospf packet',
  'ip dhcp server events', 'ip dhcp server packet', 'ip eigrp', 'ip ssh', 'ipv6 icmp', 'ipv6 nd', 'ipv6 packet', 'ipv6 ospf adj', 'eigrp packets', 'eigrp fsm', 'cdp packets', 'cdp adjacency', 'cdp events', 'lldp packets',
  'aaa authentication', 'aaa authorization', 'aaa accounting', 'radius', 'tacacs', 'ntp events', 'ntp packets', 'ppp negotiation', 'ppp authentication', 'standby', 'standby events', 'standby packets',
  'spanning-tree events', 'spanning-tree bpdu', 'sw-vlan vtp events', 'sw-vlan vtp packets', 'etherchannel', 'dot1x', 'snmp packets', 'ip bgp', 'ip bgp updates', 'crypto isakmp', 'crypto ipsec'].map(x => x.split(' '));
const DSCPW = ['default', 'ef', ...[1, 2, 3, 4].flatMap(a => [1, 2, 3].map(b => 'af' + a + b)), ...[1, 2, 3, 4, 5, 6, 7].map(a => 'cs' + a)],
  MONW = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAYW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  SHAW = ['md5', 'sha'], AAAS = ['group', 'local', 'local-case', 'enable', 'line', 'none'];
/* [modes (as cMode: # e c i x:cmap ..., * = every configuration mode), the words before (full, without "no"), what may come next, device: A R S 2 3 L] */
const TABX = [
  ['e', /^$/, 'ssh telnet'], ['#', /^$/, 'enable'],
  ['e', /^ssh( -v [12])?$/, '-l'], ['e', /^ssh$/, '-v'],
  ['#', /^clock set \S+( \d+)?$/, MONW],
  ['#', /^copy$/, 'running-config startup-config tftp: flash:'],
  ['#', /^copy (startup-config|tftp:?|flash:?)$/, 'running-config'], ['#', /^copy (running-config|tftp:?|flash:?)$/, 'startup-config'], ['#', /^copy (running-config|startup-config|tftp:?)$/, 'flash:'], ['#', /^copy (running-config|startup-config|flash:?)$/, 'tftp:'],
  ['e', /^show$/, 'startup-config', 'S'], ['e', /^show interfaces$/, 'accounting stats summary trunk', 'R'],
  ['e', /^show interfaces$/, 'accounting capabilities etherchannel stats summary', 'S'],
  ['e', /^show mac address-table$/, 'dynamic static count aging-time interface address vlan', 'S'],
  ['e', /^show spanning-tree vlan \S+$/, 'detail', 'S'], ['e', /^show spanning-tree interface \S+$/, 'detail portfast', 'S'],
  ['e', /^show errdisable$/, 'detect', 'S'], ['e', /^show ip$/, 'route', 'S'],
  ['#', /^test aaa group$/, 'radius tacacs+'],
  ['c', /^clock summer-time \S+ recurring$/, 'first last'], ['c', /^clock summer-time \S+ recurring( \S+ \S+ \S+ \S+)?$/, 'first last'],
  ['c', /^clock summer-time \S+ recurring( \S+ \S+ \S+ \S+)? (first|last|\d)$/, DAYW], ['c', /^clock summer-time \S+ recurring( \S+ \S+ \S+ \S+)? (first|last|\d) \S+$/, MONW],
  ['c', /^line$/, 'console aux vty', 'R'], ['c', /^line$/, 'console vty', 'S'],
  ['c', /^ntp (server|peer) \S+/, 'prefer key source version'],
  ['c', /^snmp-server enable traps$/, 'config snmp syslog cpu envmon hsrp ospf eigrp bgp entity'], ['c', /^snmp-server enable traps snmp\b/, 'authentication linkdown linkup coldstart warmstart'],
  ['c', /^snmp-server host \S+$/, 'traps informs version'], ['c', /^snmp-server host \S+ (traps|informs)$/, 'version'], ['c', /^snmp-server host \S+ ((traps|informs) )?version$/, '1 2c 3'], ['c', /^snmp-server host \S+ ((traps|informs) )?version 3$/, 'auth noauth priv'],
  ['c', /^snmp-server group \S+ v3 \S+$/, 'read write notify access'], ['c', /^snmp-server user \S+ \S+$/, 'v1 v2c v3'], ['c', /^snmp-server user \S+ \S+ v3$/, 'auth'], ['c', /^snmp-server user \S+ \S+ v3 auth$/, SHAW],
  ['c', /^snmp-server user \S+ \S+ v3 auth \S+ \S+$/, 'priv'], ['c', /^snmp-server user \S+ \S+ v3 auth \S+ \S+ priv$/, 'aes des 3des'], ['c', /^snmp-server user \S+ \S+ v3 auth \S+ \S+ priv aes$/, '128 192 256'],
  ['c', /^aaa authentication (login|enable|ppp|dot1x) \S+( .*)?$/, AAAS], ['c', /^aaa authorization (exec|network|commands \d+) \S+( .*)?$/, 'group local none if-authenticated'],
  ['c', /^aaa accounting (exec|network|connection|system|dot1x|commands \d+) \S+$/, 'start-stop stop-only none'], ['c', /^aaa accounting (exec|network|connection|system|dot1x|commands \d+) \S+ (start-stop|stop-only)( group \S+)?$/, 'group'],
  ['c', /^aaa .* group$/, 'radius tacacs+'],
  ['c', /^radius-server host \S+( (auth-port|acct-port) \d+)*$/, 'auth-port acct-port key timeout retransmit'], ['c', /^tacacs-server host \S+$/, 'key port timeout single-connection'],
  ['c', /^boot system$/, 'flash: tftp:'],
  ['c', /^privilege (exec|configure|interface|line) (all )?level \d+$/, 'show ping configure debug clear reload interface'], ['c', /^privilege exec (all )?level \d+ show$/, 'running-config startup-config ip interfaces version'],
  ['c', /^ip route [\d.]+ [\d.]+ \S+( \d+)?$/, 'name permanent track tag', 'L'],
  ['c', /^ip sla schedule \d+( life \S+| start-time \S+| recurring| ageout \S+)*$/, 'life start-time recurring ageout', 'L'], ['c', /^ip sla schedule \d+.* life$/, 'forever', 'L'], ['c', /^ip sla schedule \d+.* start-time$/, 'now pending after', 'L'],
  ['c', /^ip prefix-list \S+ (seq \d+ )?(permit|deny) \S+( ge \d+)?$/, 'ge le', 'L'],
  ['c', /^crypto ipsec transform-set \S+$/, 'esp-aes esp-3des esp-des esp-gcm ah-sha-hmac ah-md5-hmac', 'R'], ['c', /^crypto ipsec transform-set \S+ (esp-(aes|3des|des))( \d+)?$/, 'esp-sha-hmac esp-md5-hmac esp-sha256-hmac', 'R'],
  ['c', /^license boot module \S+$/, 'technology-package', 'R'], ['c', /^license boot module \S+ technology-package$/, 'securityk9 uck9 datak9', 'R'],
  ['c', /^ip inspect name \S+$/, 'tcp udp icmp http ftp dns', 'R'],
  ['c', /^errdisable detect cause$/, 'all', 'S'], ['c', /^spanning-tree vlan \S+$/, 'priority', 'S'],
  ['c', /^sdm prefer$/, 'default lanbase-routing dual-ipv4-and-ipv6 qos', '2'], ['c', /^sdm prefer$/, 'advanced access default routing vlan', '3'], ['c', /^sdm prefer dual-ipv4-and-ipv6$/, 'default', '2'],
  ['i', /^logging event$/, 'link-status'], ['i', /^logging event$/, 'trunk-status', 'S'], ['i', /^speed$/, 'auto'], ['i', /^duplex$/, 'auto full half'],
  ['i', /^vrrp \d+ timers$/, 'advertise learn', 'L'], ['i', /^(vrrp|glbp) \d+ authentication$/, 'text md5', 'L'], ['i', /^glbp \d+ load-balancing$/, 'round-robin host-dependent weighted', 'L'],
  ['i', /^switchport trunk allowed vlan$/, 'all none add remove except', 'S'], ['i', /^switchport port-security violation$/, 'shutdown restrict protect', 'S'],
  ['i', /^spanning-tree$/, 'bpduguard bpdufilter cost port-priority', 'S'], ['i', /^spanning-tree (bpduguard|bpdufilter)$/, 'enable disable', 'S'], ['i', /^storm-control action$/, 'shutdown trap', 'S'],
  ['i', /^(authentication|access-session) host-mode$/, 'multi-auth multi-domain multi-host single-host', 'S'], ['i', /^(authentication|access-session) (order|priority)( .*)?$/, 'dot1x mab webauth', 'S'], ['i', /^(authentication|access-session) violation$/, 'shutdown restrict protect replace', 'S'],
  ['r:rip r:eigrp', /^$/, 'network'], ['r:rip r:eigrp', /^redistribute (static|connected|rip|\w+ \d+)$/, 'metric route-map'], ['r:eigrp', /^eigrp stub\b/, 'connected summary static redistributed receive-only'],
  ['x:cmap', /^match (not )?protocol$/, 'http https ftp dns icmp ssh telnet smtp rtp sip ntp tftp snmp'], ['x:cmap', /^match (not )?(ip )?dscp( .*)?$/, DSCPW], ['x:pmapc', /^set (ip )?dscp$/, DSCPW],
  ['x:pmapc', /^police$/, 'cir rate'], ['x:pmapc', /^police cir \d+$/, 'bc conform-action'], ['x:isakmp', /^(encryption|encr)$/, 'aes 3des des'], ['x:isakmp', /^hash$/, 'md5 sha sha256 sha384 sha512'], ['x:isakmp', /^authentication$/, 'pre-share rsa-sig']
].map(([m, re, w, dv]) => [m.split(' '), re, typeof w == 'string' ? w.split(' ') : w, dv || 'A']);
const TABPING = ['repeat', 'size', 'source', 'timeout', 'df-bit', 'data', 'validate', 'verbose'];
/* the words that may follow an ACL rule: a = the words after permit/deny */
function tabAce(a, ext, v6) {
  let i = 0;
  const n = a.length, OP = ['eq', 'gt', 'lt', 'neq', 'range'], ports = Object.keys(PNUM);
  /* one address: [words that fit here] when the line ends inside it, null when it is complete */
  const adr = () => {
    if (i >= n) return ['any', 'host'];
    if (a[i] == 'any') { i++; return null }
    if (a[i] == 'host') { i += 2; return i > n ? [] : null }
    i += v6 || !ext && !/^[\d.]+$/.test(a[i + 1] || '') ? 1 : 2;
    return i > n ? [] : null
  };
  if (!ext) { const s = adr(); return s || ['log'] }
  if (!n) return v6 ? ['ipv6', ...APROTO.slice(1)] : APROTO;
  const p = a[i++], l4 = p == 'tcp' || p == 'udp' || p == '6' || p == '17';
  const port = () => {
    if (!l4 || !OP.includes(a[i])) return null;
    const need = a[i++] == 'range' ? 2 : 1;
    if (n - i < need) return ports;
    i += need;
    while (need == 1 && (/^\d+$/.test(a[i] || '') || ports.includes(a[i]))) i++;
    return null
  };
  let r = adr(), o = [];
  if (r) return r;
  if (i == n && l4) o = OP;
  if ((r = port())) return r;
  if (i == n) return o.concat(['any', 'host']);
  if ((r = adr())) return r;
  if (i == n && l4) o = OP; else o = [];
  if ((r = port())) return r;
  if (i == n && p == 'icmp') o = ICMPT.filter(x => v6 || !/^(nd-|router-|echo-request)/.test(x));
  const last = a[n - 1];
  if (i < n && last == 'dscp') return DSCPW;
  if (i < n && /^(precedence|tos|time-range|reflect|ttl|option)$/.test(last)) return [];
  return o.concat(AOPT.filter(x => p == 'tcp' || p == '6' || !/^(established|syn|ack|fin|rst|psh|urg)$/.test(x)))
}
/* the interface types of this device, spelled as IOS does */
const tabPorts = d => [...new Set(Array.from({ length: ports(d) }, (_, p) => ifLong(d, p).replace(/\d.*$/, '')))];
function tabMore(d, md, pre, have) {
  if (d.t != 'rt' && d.t != 'sw') return [];
  const exec = md == '#' || md == '>', key = exec ? md : cMode(d, { ...modes[d.id], m: md });
  let w = pre.slice(), o = [];
  /* show ... | include */
  const bar = w.indexOf('|');
  if (bar >= 0) return exec && w[0] == 'show' && bar == w.length - 1 ? ['begin', 'count', 'exclude', 'include', 'section'] : [];
  if (w[0] == 'no') { if (md == '>' || md == '#' && w.length < 2) return []; w = w.slice(1) }
  if (md == '#' && (w[0] == 'debug' || w[0] == 'undebug' && pre[0] != 'no')) {
    const q = w.slice(1);
    return [...new Set(TABDBG.filter(x => x.length > q.length && q.every((y, i) => x[i] == y)).map(x => x[q.length]))]
  }
  /* alias exec NAME <a command>, autocommand <a command> */
  const al = w[0] == 'alias' && w[1] == 'exec' && w.length > 2 ? 3 : w[0] == 'autocommand' && md == 'l' ? 1 : 0;
  if (al) { const r = helpWalk(d, '#', w.slice(al), w.length - al); return r ? r.words : [] }
  /* an address place that takes an interface */
  const s = w.join(' ');
  if (['loopback', 'port-channel', 'tunnel'].filter(x => have.includes(x)).length > 1 || /(^|\s)(interfaces?|passive-interface|update-source)$/.test(s) && !/^ip dhcp snooping|^spanning-tree/.test(s) || /^(interface|default interface) range$/.test(s) || /^(ping|traceroute) .*\bsource$/.test(s)) {
    o.push(...tabPorts(d));
    if (d.t == 'sw' && /^interface range$/.test(s)) o.push('Vlan')
  }
  if (exec && /^ping (ip |ipv6 )?(?!ip$|ipv6$)\S+( (repeat|size|timeout|source|data) \S+| df-bit| validate| verbose)*$/.test(s) && w.length > 1) o.push(...TABPING.filter(x => !w.includes(x)));
  /* ACL lines */
  let a = null, ext, v6 = false;
  if (md == 'c' && w[0] == 'access-list' && /^\d+$/.test(w[1] || '')) { a = w.slice(2); ext = isExt(w[1]) }
  else if (md == 'a') { a = /^\d+$/.test(w[0] || '') ? w.slice(1) : w; ext = tabAclExt(d) }
  else if (key == 'x:acl6') { a = w[0] == 'sequence' ? w.slice(2) : w; ext = v6 = true; if (w[0] == 'sequence' && w.length < 2) a = null }
  if (a) {
    if (!a.length) o.push('permit', 'deny', 'remark');
    else if (a[0] == 'permit' || a[0] == 'deny') o.push(...tabAce(a.slice(1), ext, v6))
  }
  TABX.forEach(([m, re, x, dv]) => { if ((m.includes(key) || m[0] == 'e' && exec) && cDevOK(dv, d) && re.test(s)) o.push(...x) });
  return [...new Set(o)].filter(x => x != 'enable' || pre.length || modes[d.id]?.m == '#')
}
/* a line that stops right after a word that needs more (interface GigabitEthernet, permit): Incomplete, not Invalid */
function tabInc(d, c) {
  const k = helpDo(d, c), t = k.c.trim().toLowerCase().split(/\s+/), n = t.length - 1, last = t[n];
  const ty = last.length > 1 && tabPorts(d).some(x => x.toLowerCase().startsWith(last)), one = /^(permit|deny|remark)$/.test(last) || n == 1 && /^ssh -[lv]$/.test(t.join(' ')) || /^(no )?network$/.test(t.join(' ')) || /range vlan$|^spanning-tree vlan \S+ priority$|allowed vlan (add|except|remove)$/.test(t.join(' '));
  if (!ty && !one) return false;
  const w = helpWalk(d, k.m, t, n), o = w ? w.more.filter(x => x.toLowerCase().startsWith(last)) : [];
  return o.length > 0 && (one || o.every(x => tabPorts(d).includes(x)))
}
/* is the ACL that is being edited an extended one? */
const tabAclExt = d => /ext/.test(aclPr(d));
/* the same words as cTable, in the spelling of IOS */
const TABCASE = { loopback: 'Loopback', 'port-channel': 'Port-channel', tunnel: 'Tunnel', null: 'Null', dialer: 'Dialer', vlan: 'Vlan' };

/* the command prompt of a PC / server: only what it really knows */
const TABPC = [[/^$/, 'arp cls exit getmac help hostname ipconfig netstat nslookup pathping ping route ssh telnet tracert ver whoami'], [/^ipconfig$/, '/all /displaydns /flushdns /release /renew /renew6'], [/^arp$/, '-a -d'], [/^ssh$/, '-l'], [/^route$/, 'print'], [/^netstat$/, '-a -n -r'], [/^getmac$/, '/v'], [/^ping$/, '-t']].map(([re, w]) => [re, w.split(' ')]);
function tabPc(d, line) {
  const w = line.trimStart().split(/\s+/), last = w.at(-1).toLowerCase(), pre = w.slice(0, -1).join(' ').toLowerCase();
  const o = (TABPC.find(x => x[0].test(pre))?.[1] || []).filter(x => x.startsWith(last) && !(x == 'cls' && d.t == 'sv')), h = o.length == 1 ? o[0] : last == '/ren' || last == '/rene' ? '/renew' : o.includes(last) ? last : null;
  return h && line.slice(0, line.length - last.length) + h + ' '
}
/* inside telnet / ssh the words are of the other device; at a password or a question Tab does nothing */
const tabDone0 = tabDone;
tabDone = function(d, line) {
  const m = modes[d.id] || {};
  if (m.ask || m.rs || m.xp || m.q || !/\S$/.test(line)) return null;
  const t = m.rem && dev(m.rem.t);
  if (t) { const sv = modes[t.id]; modes[t.id] = m.rem.mode; try { return tabDone(t, line) } finally { modes[t.id] = sv } }
  return d.t == 'rt' || d.t == 'sw' ? tabDone0(d, line) : tabPc(d, line)
};
