/* ===== mode-aware ? help ===== */
function helpModesCore(j) {
  const ALL = ['>', '#', 'c', 'i', 'r', 'd', 'l', 'a', 'v'],
    CFG = ['c', 'i', 'r', 'd', 'l', 'a', 'v'],
    EX = ['>', '#'];
  let t = j;
  if (t == 'exit') return ALL;
  if (t == 'end') return CFG;
  if (t.startsWith('no ')) {
    t = t.slice(3);
    if (/^(shutdown|ip address|ip |switchport|ipv6 address|description|duplex|speed|standby|spanning-tree portfast|channel-group)/.test(t) && !/^(ip (routing|domain|cef|http|source|gratuitous|route|classless|subnet)|ip domain)/.test(t)) return ['i', 'c'];
    if (/^(passive-interface|router-id|default-information)/.test(t)) return ['r'];
    return ['c']
  }
  if (/^enable (password|secret)/.test(t)) return ['c'];
  if (t == 'enable') return ['>'];
  if (t == 'disable') return ['#'];
  if (/^(configure|copy|erase|write|reload|clear|clock set|debug)/.test(t) || t == 'write') return ['#'];
  if (/^show (running-config|startup-config)/.test(t)) return ['#'];
  if (/^(show|ping|traceroute|terminal)/.test(t)) return EX;
  if (/^(clock rate|bandwidth|duplex|speed|description|shutdown|encapsulation|standby|channel-group|switchport|ipv6 address|ipv6 ospf|ip address|ip access-group|ip helper-address|ip nat (inside|outside)$|ip ospf|spanning-tree portfast)/.test(t) && !/^ip nat (inside|outside) source/.test(t)) return ['i'];
  if (/^(logging synchronous|login|password|transport|exec-timeout)/.test(t)) return ['l'];
  if (/^(default-information|passive-interface|router-id)/.test(t)) return ['r'];
  if (t == 'network * *') return ['r', 'd'];
  if (/^network/.test(t)) return ['r'];
  if (/^(default-router|dns-server)/.test(t)) return ['d'];
  if (/^(permit|deny|remark)/.test(t)) return ['a'];
  if (t == 'name *') return ['v'];
  if (/^interface/.test(t)) return ['c', 'i'];
  return ['c']
}

function helpOKCore(j, d) {
  const sw = d.t == 'sw' && !d.l3,
    swOnly = /^(switchport|spanning-tree|vlan|vtp|channel-group|mls|name|ip default-gateway|show (vlan|mac|spanning|etherchannel|port-sec|interfaces (status|trunk))|no (switchport|vlan)|interface vlan)/,
    rtOnly = /^(encapsulation|router |ip ospf|ip nat|ip dhcp pool|ip dhcp excluded|ipv6 |standby|network|router-id|passive-interface|default-information|ip route|ip routing|ip helper-address|clock rate|show ip (ospf|route|protocols|nat|arp)|show ipv6|show standby|show arp|show startup|clear ip|clear arp|no ip routing)/;
  if (d.t == 'rt') {
    if (swOnly.test(j) && !/^interface/.test(j)) return false
  } else if (sw) {
    if (rtOnly.test(j) && !/^show (ip arp)/.test(j)) return false
  }
  return true
}

function helpPool(d, m0) {
  const m = m0 || (modes[d.id]?.m) || '>';
  const out = CMDS.filter(p => {
    const j = p.join(' ');
    return helpModes(j).includes(m) && helpOK(j, d)
  });
  if (m != '>' && m != '#') out.push(['do']);
  return out
}

function helpDo(d, c) {
  const m = modes[d.id]?.m || '>';
  if (m != '>' && m != '#' && /^\s*do\s+/i.test(c)) return {
    c: c.replace(/^\s*do\s+/i, ''),
    m: '#'
  };
  return {
    c,
    m
  }
}
