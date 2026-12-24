/* ===== Every CLI mode and the commands that belong to it =====
   mKey(d) = the mode of a device as written after @ in the command table: '>' '#' 'c' 'i' 'l' 'r:ospf' 'x:cmap' ...
   mPool(d, key) = the commands of a mode on this device.   cWhere(d, line) = every mode where the line is valid.
   mPath(d, key) = the commands that lead to a mode.        MNAME = the name of each mode.
   Used by: ? (helpPool), the hints (cmdHint in 73), refusing a command of another mode (cmdModeBad), the "commands here" window. */
const MNAME = {
  '>': 'מצב משתמש', '#': 'מצב מנהל (privileged)', c: 'הגדרות כלליות', i: 'הגדרת ממשק', l: 'הגדרת קו (console / vty)', v: 'הגדרת VLAN', d: 'מאגר כתובות DHCP', a: 'רשימת גישה (ACL)',
  'r:ospf': 'ניתוב OSPF', 'r:rip': 'ניתוב RIP', 'r:eigrp': 'ניתוב EIGRP', 'r:ospf3': 'ניתוב OSPFv3 (IPv6)', 'x:bgp': 'ניתוב BGP', 'x:bgpaf': 'BGP: משפחת כתובות', 'x:isis': 'ניתוב IS-IS / OSPFv3',
  'x:eign': 'EIGRP עם שם', 'x:eigaf': 'EIGRP: משפחת כתובות', 'x:rip6': 'ניתוב RIPng (IPv6)', 'x:eig6': 'ניתוב EIGRP ל-IPv6', 'x:vif': 'ממשק לוגי (Tunnel / Port-channel)',
  'x:acl6': 'רשימת גישה IPv6', 'x:macacl': 'רשימת גישה לפי MAC', 'x:arpacl': 'רשימת גישה ARP', 'x:vmap': 'VLAN access-map', 'x:dhcp6': 'מאגר DHCPv6', 'x:mst': 'הגדרת MST', 'x:rmap': 'route-map',
  'x:cmap': 'QoS: class-map', 'x:pmap': 'QoS: policy-map', 'x:pmapc': 'QoS: class בתוך policy-map', 'x:pmt': 'parameter-map', 'x:trange': 'טווח זמן', 'x:track': 'מעקב (track)', 'x:sla': 'IP SLA', 'x:slae': 'IP SLA: הבדיקה עצמה',
  'x:keych': 'key chain', 'x:key': 'key chain: מפתח', 'x:vrf': 'VRF', 'x:vrfaf': 'VRF: משפחת כתובות', 'x:radius': 'שרת RADIUS', 'x:tacacs': 'שרת TACACS+', 'x:aaag': 'קבוצת שרתי AAA', 'x:view': 'תצוגת CLI (parser view)',
  'x:archive': 'ארכיון הגדרות', 'x:archlog': 'ארכיון: רישום שינויים', 'x:eem': 'EEM applet', 'x:kronp': 'kron: רשימת פקודות', 'x:krono': 'kron: תזמון', 'x:flowe': 'NetFlow: exporter', 'x:flowr': 'NetFlow: record', 'x:flowm': 'NetFlow: monitor',
  'x:isakmp': 'VPN: מדיניות ISAKMP', 'x:isag': 'VPN: קבוצת לקוחות', 'x:isapr': 'VPN: פרופיל ISAKMP', 'x:ckr': 'VPN: keyring', 'x:tset': 'VPN: transform-set', 'x:cmapx': 'VPN: crypto map', 'x:cdyn': 'VPN: dynamic-map', 'x:ipsecp': 'VPN: פרופיל IPsec',
  'x:ik2p': 'IKEv2: proposal', 'x:ik2pol': 'IKEv2: policy', 'x:ik2key': 'IKEv2: keyring', 'x:ik2prof': 'IKEv2: profile', 'x:ptp': 'תעודות (trustpoint)', 'x:zone': 'חומת אש: zone', 'x:zpair': 'חומת אש: zone-pair',
  'x:ognet': 'קבוצת כתובות (object-group)', 'x:ogsvc': 'קבוצת שירותים (object-group)', 'x:rag': 'RA Guard', 'x:dtrk': 'device-tracking', 'x:vconf': 'הגדרות VLAN (vlan configuration)', 'x:npol': 'network-policy',
  'x:tsvc': 'טלפוניה (CME)', 'x:edn': 'טלפוניה: מספר', 'x:eph': 'טלפוניה: מכשיר', 'x:dpeer': 'טלפוניה: dial-peer', 'x:vport': 'טלפוניה: יציאת קול', 'x:sip': 'טלפוניה: SIP', 'x:gw': 'טלפוניה: gateway',
  'x:ctl': 'controller', 'x:srvi': 'service instance', 'x:ccfg': 'call-home', 'x:red': 'redundancy', 'x:bfdt': 'BFD template'
};
/* the prompt between ( ) */
const MPROMPT = { c: 'config', i: 'config-if', l: 'config-line', v: 'config-vlan', d: 'dhcp-config', a: 'config-ext-nacl', 'r:ospf': 'config-router', 'r:rip': 'config-router', 'r:eigrp': 'config-router', 'r:ospf3': 'config-rtr' };
const mPrompt = k => k == '>' || k == '#' ? k : '(' + (MPROMPT[k] || CMODE[k.slice(2)] || 'config') + ')#';
const mKey = d => { const m = modes[d.id]; return m && m.m ? cMode(d, m) : '>' };
const MKEYS = Object.keys(MNAME), MORDER = k => { const i = MKEYS.indexOf(k); return i < 0 ? 99 : i };
/* the routing commands from before the table: which protocol has them */
const rOld = (j, pr) => {
  const t = j.replace(/^no /, '');
  if (/^(redistribute|passive-interface)/.test(t)) return true;
  if (/^network/.test(t)) return /area/.test(t) ? pr == 'ospf' : pr == 'eigrp' || pr == 'rip' && !/\* \*/.test(t);
  if (/^version/.test(t)) return pr == 'rip';
  if (/^auto-summary/.test(t)) return pr == 'rip' || pr == 'eigrp';
  if (/^default-information/.test(t)) return pr != 'eigrp';
  if (/^eigrp/.test(t)) return pr == 'eigrp';
  return pr == 'ospf' || pr == 'ospf3' && !/^(neighbor|distance ospf|compatible|capability|ignore|ispf|prefix-suppression|ttl-security)/.test(t)
};
/* what helpModes says about the older commands, corrected */
const mOldModes = j => /^(telnet|ssh)( |$)/.test(j) ? ['>', '#'] : /^(no )?spanning-tree portfast.* default$/.test(j) ? ['c'] : /^no (network|version|auto-summary)/.test(j) ? ['r'] : helpModes(j);
const MPOOL = new Map();
const mDev = d => d.t == 'rt' ? 'R' : isL3m(d) ? '3' : '2';
function mPool(d, key) {
  const id = mDev(d) + (d.model || '') + !!d.l3 + key + CMDS.length;
  if (MPOOL.has(id)) return MPOOL.get(id);
  /* an L3 switch has the routing commands also before "ip routing" */
  const L = key[0], exec = L == '>' || L == '#', out = [], seen = new Set(), dx = isL3m(d) && !d.l3 ? { ...d, l3: 1 } : d;
  for (const p of CMDS) {
    const j = p.join(' '), h = CMODES.get(j);
    if (seen.has(j) || L == 'c' && /^no (ip address|ip access-group|ipv6 address|ipv6 ospf|switchport|bandwidth|description|duplex|speed)\b/.test(j)) continue; /* interface commands */
    const same = h ? h.filter(([q]) => exec ? q == 'e' || q == L : q[0] == L && (L != 'x' || q == key)) : [];
    const ok = same.some(([q, dv]) => (exec || q == key) && cDevOK(dv, d)) ||
      L != 'x' && (!h || cOld.has(j)) && mOldModes(j).includes(L) && helpOK(j, dx) && (L != 'r' || !same.some(([q]) => q == key) && rOld(j, key.slice(2)));
    /* also an OSPF command (49-ospf.js), the table has it only for EIGRP */
    if (ok || key == 'r:ospf' && j == 'traffic-share min across-interfaces' && d.t != 'sw') { seen.add(j); out.push(p) }
  }
  /* sorted by the first letter, to look only at what can match */
  const by = {};
  out.forEach(p => { const w = p[0] == 'no' && p[1] ? 'no ' + p[1][0] : p[0][0]; (by[w] = by[w] || []).push(p) });
  const r = { all: out, by };
  MPOOL.set(id, r);
  return r
}
/* modes that this kind of device cannot enter */
const mNever = (d, k) => d.t == 'rt' ? k == 'v' : k == 'x:vif' || !isL3m(d) && /^r:|^x:(eig|rip6|bgp|isis)/.test(k);
const mHave = d => MKEYS.filter(k => !mNever(d, k) && mPool(d, k).all.some(p => !/^(exit|end|do|interface)$/.test(p[0])));
/* is the line valid in this mode of this device? returns the full words, or '' */
function mValid(d, key, line) {
  const w = line.trim().split(/\s+/), no = /^no$/i.test(w[0]), a = (no ? w[1] : w[0]) || '', by = mPool(d, key).by, f = a[0]?.toLowerCase();
  if (!f) return '';
  const pool = (no ? [...(by['no ' + f] || []), ...(by['no *'] || [])] : [...(by[f] || []), ...(by['*'] || [])]);
  if (!pool.length) return '';
  const r = checkIn(line, pool);
  if (!r.t || key != 'r:ospf' && /^(no )?network .* area/.test(r.t) || key[0] == 'r' && /^(no )?neighbor \S+ (remote-as|update-source|next-hop-self|activate|ebgp-multihop|route-reflector-client)/.test(r.t)) return '';
  const T = r.t.split(' '), full = w.length == T.length ? T.map((x, i) => x == '*' ? w[i] : x) : T, b = no ? full.slice(1) : full;
  const list = (CIDX.get((key == '>' || key == '#' ? 'e' : key) + ' ' + b[0].toLowerCase()) || []).concat(CIDX.get(key + ' *') || []);
  /* the values must fit too: "10 permit ..." is not "name SALES" */
  if (list.length && !cFind(d, key, b, no)?.sp && !pool.some(p => p[no ? 1 : 0] != '*' && (cOld.has(p.join(' ')) || !CMODES.has(p.join(' '))) && checkIn(line, [p]).t)) return '';
  return full.join(' ')
}
let cwLast = ['', []];
function cWhere(d, line) {
  const id = [d.id, d.t, d.model, line, CMDS.length].join('|');
  if (cwLast[0] != id) cwLast = [id, mHave(d).filter(k => { try { return mValid(d, k, line) } catch (e) { return false } })];
  return cwLast[1]
}
/* the kinds of device (other than this one) that have the command */
function cOther(d, line) {
  return [['rt', '2911', 'נתב'], ['sw', '3650', "סוויץ' L3 (3650)"], ['sw', '2960', "סוויץ' 2960"]].filter(([t, md]) => {
    const f = { id: -1, t, model: md, name: 'X', if: [], sw: {}, routes: [], vlans: {} };
    return mDev(f) != mDev(d) && mHave(f).some(k => { try { return mValid(f, k, line) } catch (e) { return false } })
  }).map(x => x[2])
}

/* ---------- how to get to a mode ---------- */
const CLINES = CTL; /* [mode, devices, line] of the table, filled by cTable */
const mPort = d => { const r = pname(d, 0).match(/^([A-Za-z])[A-Za-z]*([\d/]+)$/); return r ? r[1].toLowerCase() + r[2] : 'g0/0' };
function mSample(d, line) {
  const w = cExpand(line.replace(/!/g, ' '))[0].filter(x => x != 'LINE');
  return w.map((x, i) => {
    const r = x.match(/^<(\d+)-(\d+)>$/);
    if (r) return String(+r[1] <= 10 && +r[2] >= 10 && w[i - 1] != 'sla' && w[0] != 'track' ? 10 : +r[1] || 1);
    return ({ 'A.B.C.D': '10.0.0.1', 'X:X::X': '2001:db8::1', 'X:X::X/P': '2001:db8::/64', MAC: '0011.2233.4455', VLANS: '10', WORD: 'NAME', IF: mPort(d) })[x] || x
  }).join(' ')
}
const MENTER = {
  i: d => 'interface ' + mPort(d), l: () => 'line vty 0 4', v: () => 'vlan 10', d: () => 'ip dhcp pool LAN', a: () => 'ip access-list extended NAME', 'r:ospf': () => 'router ospf 1', 'r:rip': () => 'router rip', 'r:eigrp': () => 'router eigrp 1',
  'r:ospf3': () => 'ipv6 router ospf 1', 'x:eign': () => 'router eigrp NAME', 'x:acl6': () => 'ipv6 access-list NAME', 'x:vif': d => d.t == 'rt' ? 'interface tunnel 0' : 'interface port-channel 1', 'x:rmap': () => 'route-map NAME permit 10',
  'x:cmap': () => 'class-map match-any NAME', 'x:track': d => 'track 1 interface ' + mPort(d) + ' line-protocol', 'x:trange': () => 'time-range NAME', 'x:isis': () => 'router isis', 'x:ctl': () => 'controller t1 0/0/0', 'x:tset': () => 'crypto ipsec transform-set NAME esp-aes esp-sha-hmac',
  'x:krono': () => 'kron occurrence NAME at 23:00 recurring', 'x:vport': () => 'voice-port 0/0/0', 'x:vmap': () => 'vlan access-map NAME 10', 'x:red': () => 'redundancy', 'x:key': () => 'key 1', 'x:isakmp': () => 'crypto isakmp policy 10', 'x:pmapc': () => 'class class-default'
};
/* [commands from the user prompt to the mode] */
function mPath(d, key, deep = 0) {
  if (key == '>') return [];
  if (key == '#') return ['enable'];
  if (key == 'c') return ['enable', 'configure terminal'];
  const k = key.slice(2), L = key[0] == 'x' ? CLINES.filter(([, dv, l]) => new RegExp('> ' + k + '$').test(l) && cDevOK(dv, d)) : [], top = L.find(x => x[0] == 'c') || (MENTER[key] && !L.length ? null : L[0]);
  const up = !top || top[0] == 'c' || deep > 3 ? 'c' : top[0], own = MENTER[key]?.(d) || (top ? mSample(d, top[2].replace(/^[~&^.]/, '').replace(/ > \w+$/, '')) : '');
  /* routing on an L3 switch needs "ip routing" first */
  const pre = isL3m(d) && !d.l3 && /^(ipv6 )?router /.test(own) ? ['ip routing'] : [];
  return [...mPath(d, up, deep + 1), ...pre, ...(own ? [own] : [])]
}
/* from where the device is now to the mode: "end" is not needed, a global command works from any configuration mode */
const mSteps = (d, key, md) => { const p = mPath(d, key); return md == '>' ? p : md == '#' ? p.slice(1) : p.slice(2) };

/* ---------- hints: which mode does the command belong to ---------- */
function modeHint(d, line, W) {
  const cur = mKey(d), md = cur[0];
  if (!W.length) {
    const o = cOther(d, line);
    return o.length ? 'הפקודה הזו לא קיימת בציוד הזה. היא קיימת ב: ' + o.join(', ') : ''
  }
  let L = W.filter(k => k != '>' && k != '#').sort((a, b) => MORDER(a) - MORDER(b));
  if (!L.length) return '';
  if (L.includes('c')) return (md == '>' ? 'זו פקודת הגדרה. קודם כותבים enable ואז conf t, ואז: ' : 'זו פקודת הגדרה. קודם כותבים conf t, ואז: ') + line.trim();
  if (L.includes('i')) L = ['i'];
  /* the usual modes first; the rare ones only when nothing else has the command */
  if (L.some(k => MORDER(k) <= MORDER('x:cmap'))) L = L.filter(k => MORDER(k) <= MORDER('x:cmap'));
  const one = k => MNAME[k] + ' \u200e' + mPrompt(k) + '\u200e', go = k => mSteps(d, k, md).join(' → ');
  if (L.length == 1) return 'הפקודה שייכת למצב: ' + one(L[0]) + '. נכנסים עם: ' + go(L[0]);
  return 'הפקודה שייכת לכמה מצבים: ' + L.slice(0, 3).map(k => MNAME[k] + ' (' + go(k) + ')').join(', ') + (L.length > 3 ? '…' : '')
}
/* the modes that open this one: IOS takes their commands here too ("class B" inside class A) */
const mUp = k => k[0] != 'x' ? [] : CLINES.filter(([q, , l]) => q != 'c' && q != 'i' && l.endsWith('> ' + k.slice(2))).map(x => x[0]);
/* a command that exists only in other modes (or only on other devices) */
function modeWrong(d, line) {
  const m = modes[d.id], cur = mKey(d);
  if (d.t != 'rt' && d.t != 'sw' || m && (m.ask || m.xp || m.q || m.rem || m.rs) || /[?|;]/.test(line) || /^(do|exit|end|\S+:$)( |$)/i.test(line)) return null;
  if (check(line.trim(), d).err == 'amb' || tabInc(d, line.trim()) || hintSpace(d, line.trim(), m?.m || '>')) return null;
  const W = cWhere(d, line);
  /* "no speed 100", "no log config": a command that is right here (or one mode up) is right with "no" too */
  const up = mUp(cur), pos = line.trim().replace(/^no\s+/i, '');
  if (up.some(k => W.includes(k)) || pos != line.trim() && [cur, ...up].some(k => cWhere(d, pos).includes(k))) return null;
  /* the beginning of a command of this mode or of global configuration: "% Incomplete command.", not another mode */
  if (cur != '>' && cur != '#' && [cur, ...(W.includes('i') ? [] : ['c'])].some(k => checkIn(line, mPool(d, k).all).err == 'inc')) return null;
  if (W.includes(cur) || cur != '>' && cur != '#' && (W.includes('c') || W.includes('#') || W.includes('>')) || cur == 'x:vif' && W.includes('i')) return null;
  if (cur == '>' && W.includes('#')) return null;
  return W.length || cOther(d, line).length ? W : null
}
/* commands that IOS runs from every configuration mode and that leave the sub-mode */
const GLOBAL_OLD = /^(no )?(hostname|enable secret|ip route|ip nat (pool|inside source)|ip domain-name|ip host|ip ssh|ipv6 (route|unicast-routing)|spanning-tree (vlan|mode)|cdp run|lldp run|vtp|service|banner|clock timezone|errdisable|login block-for|security passwords)( |$)/;
function modeLeaves(d, line, cur) {
  if (cur == 'c' || cur == '#' || cur == '>') return false;
  const W = cWhere(d, line), t = W.includes('c') && !W.includes(cur) && !(cur == 'x:vif' && W.includes('i')) && mValid(d, 'c', line);
  if (!t) return false;
  const j = checkIn(line, mPool(d, 'c').all).t || '';
  return GLOBAL_OLD.test(j) || (CMODES.get(j) || []).some(([q]) => q == 'c') && !cOld.has(j)
}

/* ---------- ? : exactly the commands of the current mode ---------- */
const helpPoolM = helpPool;
helpPool = function(d, m0) {
  const m = modes[d.id] || {}, md = m0 || m.m || '>';
  if (md == '>' || md == '#' || d.t != 'rt' && d.t != 'sw' || md != (m.m || '>')) return helpPoolM(d, m0);
  return mPool(d, cMode(d, m)).all.concat([['do'], ['exit'], ['end']])
};

/* ---------- window: where am I, and what can I type here ---------- */
const MTOP = {
  '>': ['enable', 'show version', 'show ip interface brief', 'ping A.B.C.D', 'traceroute A.B.C.D'],
  '#': ['configure terminal', 'show running-config', 'show ip interface brief', 'show ip route', 'show vlan brief', 'show interfaces trunk', 'show ip ospf neighbor', 'copy running-config startup-config', 'ping A.B.C.D', 'reload', 'disable'],
  c: ['hostname WORD', 'interface IF', 'interface range IF', 'vlan <1-4094>', 'ip route A.B.C.D A.B.C.D A.B.C.D', 'router ospf <1-65535>', 'ip dhcp pool WORD', 'ip dhcp excluded-address A.B.C.D A.B.C.D', 'ip access-list extended WORD', 'line vty 0 4', 'enable secret LINE', 'username WORD secret LINE', 'ip routing', 'spanning-tree vlan 1 root primary'],
  i: ['ip address A.B.C.D A.B.C.D', 'no shutdown', 'description LINE', 'encapsulation dot1q <1-4094>', 'switchport mode access', 'switchport access vlan <1-4094>', 'switchport mode trunk', 'switchport trunk allowed vlan VLANS', 'channel-group <1-48> mode active', 'spanning-tree portfast', 'switchport port-security', 'ip nat inside', 'ip nat outside', 'ip access-group WORD in', 'ip helper-address A.B.C.D', 'ip ospf <1-65535> area <0-255>'],
  l: ['password LINE', 'login', 'login local', 'transport input ssh', 'exec-timeout 5 0', 'logging synchronous', 'access-class WORD in'],
  v: ['name WORD', 'state active'], d: ['network A.B.C.D A.B.C.D', 'default-router A.B.C.D', 'dns-server A.B.C.D', 'domain-name WORD', 'lease 1'],
  a: ['permit tcp any any eq 80', 'permit ip any any', 'deny ip host A.B.C.D any', 'remark LINE'],
  'r:ospf': ['network A.B.C.D A.B.C.D area <0-255>', 'router-id A.B.C.D', 'passive-interface IF', 'default-information originate'], 'r:rip': ['version 2', 'network A.B.C.D', 'no auto-summary', 'passive-interface IF'],
  'r:eigrp': ['network A.B.C.D A.B.C.D', 'no auto-summary', 'passive-interface IF', 'eigrp router-id A.B.C.D'], 'r:ospf3': ['router-id A.B.C.D', 'passive-interface IF']
};
const mNice = s => s.replace(/^[~&^.]/, '').replace(/ (=>|>) \w+$/, '').replace(/!/g, '').replace(/\s+/g, ' ').trim();
/* rows of a mode: the lines of the table, and the older commands that the table does not have */
function mRows(d, key) {
  const exec = key == '>' || key == '#', rows = new Set();
  CLINES.forEach(([q, dv, l]) => { if ((exec ? q == 'e' || q == key : q == key) && cDevOK(dv, d)) rows.add(mNice(l)) });
  const J = exec ? helpPoolM(d, key).map(p => p.join(' ')) : mPool(d, key).all.map(p => p.join(' '));
  J.forEach(j => {
    if (CMODES.has(j) && CMODES.get(j).some(([q]) => exec ? q == 'e' || q == key : q == key) || /^(no|do) /.test(j) || j == 'do' || /^banner motd \* \*/.test(j)) return;
    let n = 0;
    rows.add(j.split(' ').map((x, i, a) => x != '*' ? x : (n++, (ARGHELP[a.slice(0, i).join(' ')] || ['WORD'])[0].trim().split(/\s/)[0])).join(' '))
  });
  return [...rows].sort((a, b) => a.replace(/^[^a-z]+/i, '~') < b.replace(/^[^a-z]+/i, '~') ? -1 : 1)
}
function mExpl(row, key) {
  const t = cExpand(row)[0].join(' ').toLowerCase(), hit = EXPL.find(([md, re]) => (!md || md == key[0]) && re.test(t.replace(/^no (?!shutdown|switchport|ip domain-lookup|auto-summary)/, '')));
  return hit ? hit[2] : ''
}
function modesOpen(d, key0) {
  document.getElementById('modebox')?.remove();
  const box = document.createElement('div'), here = mKey(d);
  box.id = 'modebox';
  box.innerHTML = `<div class="lbox" role="dialog" aria-label="מצבים ופקודות"><div class="lhead"><b>מצבים ופקודות</b><input id="mq" type="search" placeholder="חיפוש פקודה בכל המצבים" spellcheck="false" autocapitalize="off"><button id="mclose" title="סגירה" aria-label="סגירה">✕</button></div>
<div class="mcols"><nav></nav><div class="mbody"></div></div></div>`;
  document.body.append(box);
  const nav = box.querySelector('nav'), body = box.querySelector('.mbody'), q = box.querySelector('#mq'), keys = mHave(d);
  let key = key0 || here;
  const row = (r, k) => `<button class="mr" data-k="${k}" data-r="${esc(r)}"><code dir="ltr">${esc(r)}</code><span>${esc(mExpl(r, k))}</span></button>`;
  const show = k => {
    key = k;
    const path = mPath(d, k), R = mRows(d, k), top = (MTOP[k] || []).filter(t => mValid(d, k, mSample(d, t.replace('LINE', 'text'))));
    nav.innerHTML = keys.map(x => `<button data-m="${x}" class="${x == k ? 'on' : ''}"><span>${x == here ? '📍 ' : ''}${esc(MNAME[x])}</span><code dir="ltr">${esc(mPrompt(x))}</code></button>`).join('');
    body.innerHTML = `<h3>${esc(MNAME[k])} ${k == here ? '<i>אתם כאן</i>' : ''}</h3><p><code dir="ltr">${esc(k == here ? promptText(d).trim() : d.name + mPrompt(k))}</code></p>` +
      (path.length ? `<p>איך נכנסים: <code dir="ltr">${path.map(esc).join(' → ')}</code></p>` : '') +
      `<p>${k == '>' ? 'יוצאים עם exit.' : k == '#' ? 'חוזרים למצב משתמש עם disable.' : 'exit חוזר צעד אחד אחורה, ו-end (או Ctrl+Z) חוזר למצב מנהל.'}</p>` +
      (top.length ? '<h4>הנפוצות</h4>' + top.map(r => row(r, k)).join('') : '') + `<h4>כל הפקודות במצב הזה <small>${R.length}</small></h4>` + R.map(r => row(r, k)).join('');
    body.scrollTop = 0;
    nav.querySelector('.on')?.scrollIntoView({ block: 'nearest' })
  };
  let all = null;
  const find = () => {
    const t = q.value.trim().toLowerCase().split(/\s+/);
    if (!t[0]) return show(key);
    all = all || keys.flatMap(k => mRows(d, k).map(r => [k, r, r.toLowerCase().split(/[\s{}|[\]]+/), mExpl(r, k)]));
    const L = all.filter(([, r, w, x]) => { let i = 0; return t.every(z => { const n = w.findIndex((y, j) => j >= i && y.startsWith(z)); if (n < 0) return false; i = n + 1; return true }) || x.includes(q.value.trim()) });
    /* commands that begin with the words come first, and the current mode before the others */
    const rank = x => (x[1].toLowerCase().replace(/^no /, '').startsWith(t[0]) ? 0 : 2) + (x[0] == here ? 0 : 1);
    L.sort((a, b) => rank(a) - rank(b) || MORDER(a[0]) - MORDER(b[0]));
    let last = '';
    body.innerHTML = (L.length ? '' : '<p>לא נמצאה פקודה כזו בציוד הזה.</p>') + L.slice(0, 150).map(([k, r]) => (k != last ? `<h4>${esc(MNAME[last = k])} <code dir="ltr">${esc(mPrompt(k))}</code></h4>` : '') + row(r, k)).join('') + (L.length > 150 ? '<p>יש עוד תוצאות. כתבו עוד אותיות.</p>' : '')
  };
  const close = () => { box.remove(); $('#cmd')?.focus() };
  q.oninput = find;
  nav.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { q.value = ''; show(b.dataset.m) } };
  body.onclick = e => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    box.remove();
    const i = $('#cmd');
    if (!i || cur()?.id != d.id) return;
    /* the part that has to be filled in is left out */
    const w = cExpand(b.dataset.r)[0], n = w.findIndex(cIsVal);
    i.value = (n < 0 ? w : w.slice(0, n)).join(' ') + (n < 0 ? '' : ' ');
    i.focus();
    i.dispatchEvent(new Event('input'))
  };
  box.querySelector('#mclose').onclick = close;
  box.onpointerdown = e => { if (e.target == box) close() };
  box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key == 'Escape') close() });
  show(key);
  q.focus()
}
/* the button beside the prompt: the name of the mode */
const promptM = prompt_;
prompt_ = function() {
  promptM();
  const d = cur(), e = $('#prm');
  if (!d || !e) return;
  let b = $('#modeb');
  if (d.t != 'rt' && d.t != 'sw') return b?.remove();
  if (!b) {
    b = document.createElement('button');
    b.id = 'modeb';
    b.title = 'באיזה מצב אתם, ומה אפשר לכתוב כאן';
    b.onclick = () => { const x = cur(); if (x) modesOpen(x) };
    e.after(b)
  }
  const m = modes[d.id];
  b.hidden = !!(m && (m.ask || m.q || m.xp || m.rem || m.rs));
  b.innerHTML = '<bdi>' + esc(MNAME[mKey(d)] || '') + '</bdi> · ' + 'פקודות'
};
