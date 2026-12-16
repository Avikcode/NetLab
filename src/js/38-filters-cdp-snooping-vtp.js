/* ===== output filters, extra show commands, CDP/LLDP, DHCP snooping, DAI, VTP ===== */
let capId = null,
  capBuf = [];
const outCP = out;
out = function(d, s) {
  if (capId === d.id) {
    capBuf.push(s);
    return
  }
  outCP(d, s)
};

function runCap(d, cmd) {
  const pi = capId,
    pb = capBuf;
  capId = d.id;
  capBuf = [];
  let b;
  try {
    run(d, cmd)
  } finally {
    b = capBuf;
    capId = pi;
    capBuf = pb
  }
  const t = b.join('').split('\n');
  t.pop();
  return {
    echo: t[0] || '',
    body: t.slice(1)
  }
}

function pipeFilter(lines, kind, pat) {
  let re;
  try {
    re = new RegExp(pat)
  } catch (e) {
    re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  }
  if (kind == 'include') return lines.filter(l => re.test(l));
  if (kind == 'exclude') return lines.filter(l => !re.test(l));
  if (kind == 'begin') {
    const i = lines.findIndex(l => re.test(l));
    return i < 0 ? [] : lines.slice(i)
  }
  const blocks = [];
  lines.forEach(l => {
    if (/^\s/.test(l) && blocks.length) blocks.at(-1).push(l);
    else blocks.push([l])
  });
  return blocks.filter(b => b.some(l => re.test(l))).flat()
}
const portUp = (d, p) => d.t == 'sw' ? !d.sw?.[p]?.off : !d.down?.[p];
/* layer of run() - priority order: 90-layers.js */
function runFiltersCdpSnooping(d, line, next) {
  const m0 = modes[d.id],
    c = line.trim();
  if ((d.t == 'rt' || d.t == 'sw') && !(m0 && (m0.ask || m0.xp)) && c && !/\?$/.test(c)) {
    let pm;
    if ((pm = c.match(/^(.*?\S)\s*\|\s*(\w+)\s+(.+)$/))) {
      const w = pm[2].toLowerCase(),
        kind = ['include', 'exclude', 'begin', 'section'].find(k => k.startsWith(w));
      if (kind) {
        const r = runCap(d, pm[1]),
          echo = r.echo.endsWith(pm[1]) ? r.echo.slice(0, r.echo.length - pm[1].length) + c : r.echo + ' | ' + pm[2] + ' ' + pm[3],
          lines = pipeFilter(r.body, kind, pm[3].trim());
        out(d, echo + '\n' + lines.map(l => l + '\n').join(''));
        prompt_();
        return
      }
    }
    if ((pm = c.match(/^(sh\w*)\s+ip\s+access-lists?(\s+\S+)?$/i)) && !(m0.m && m0.m != '>' && m0.m != '#')) {
      const r = runCap(d, pm[1] + ' access-lists' + (pm[2] || ''));
      out(d, r.echo.replace(/access-lists.*$/, c.replace(/^sh\w*\s+/, '')) + '\n' + r.body.map(l => l + '\n').join(''));
      prompt_();
      return
    }
    if ((pm = c.match(/^sh\w*\s+run\w*(?:-config)?\s+int\w*\s+(\S+)$/i)) && (m0.m == '>' || m0.m == '#')) {
      const nm = pm[1].toLowerCase().replace(/^(fastethernet|fa)/, 'f').replace(/^(gigabitethernet|gi)/, 'g'),
        r = runCap(d, 'show running-config'),
        i = r.body.findIndex(l => l.toLowerCase() == 'interface ' + nm);
      if (i < 0) {
        out(d, r.echo.replace(/show.*$/, c) + '\n% Invalid input detected at \'^\' marker.\n');
        prompt_();
        return
      }
      let j = i + 1;
      while (j < r.body.length && /^\s/.test(r.body[j])) j++;
      const blk = r.body.slice(i, j);
      out(d, r.echo.replace(/show.*$/, c) + '\nBuilding configuration...\n\nCurrent configuration : ' + (blk.join('\n').length + 40) + ' bytes\n!\n' + blk.map(l => l + '\n').join('') + 'end\n');
      prompt_();
      return
    }
  }
  return next(d, line)
}
/* CDP / LLDP */
const cdpP = (d, p) => shP(d, p).replace(/^Gi/, 'Gig ').replace(/^Fa/, 'Fas '),
  plat = d => d.t == 'rt' ? 'CISCO' + (d.model || 2911) : 'WS-C' + (d.model || 2960);

function nbrLinks(d, proto) {
  const o = [];
  if (proto == 'cdp' ? d.nocdp : !d.lldp) return o;
  S.l.forEach(l => {
    const [
      [a, ap],
      [b, bp]
    ] = ends(l), me = a === d ? [ap, b, bp] : b === d ? [bp, a, ap] : null;
    if (!me) return;
    const [p, x, xp] = me;
    if (x.t != 'rt' && x.t != 'sw') return;
    if (proto == 'cdp' ? (x.nocdp || d.nocdpi?.[p] || x.nocdpi?.[xp]) : !x.lldp) return;
    if (!portUp(d, p) || !portUp(x, xp)) return;
    o.push({
      p,
      x,
      xp
    })
  });
  return o.sort((a, b) => a.p - b.p)
}
const capC = x => x.t == 'rt' ? 'R B' : x.l3 ? 'R S I' : 'S I';

function showCdp(d, detail) {
  if (d.nocdp) return '% CDP is not enabled';
  const L = nbrLinks(d, 'cdp');
  if (detail) {
    return L.map(n => '-------------------------\nDevice ID: ' + n.x.name + '\nEntry address(es): \n' + (ips(n.x)[0] ? '  IP address: ' + ips(n.x)[0].ip + '\n' : '') + 'Platform: cisco ' + plat(n.x) + ',  Capabilities: ' + (n.x.t == 'rt' ? 'Router Source-Route-Bridge' : 'Switch IGMP') + '\nInterface: ' + ifLong(d, n.p) + ',  Port ID (outgoing port): ' + ifLong(n.x, n.xp) + '\nHoldtime : ' + (177 - (n.x.id * 7) % 30) + ' sec\n\nVersion :\nCisco IOS Software, NetLab simulated ' + plat(n.x) + '\n').join('\n') + '\nTotal cdp entries displayed : ' + L.length
  }
  return 'Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge\n                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone\n\nDevice ID        Local Intrfce     Holdtme    Capability  Platform  Port ID\n' + L.map(n => n.x.name.padEnd(17) + cdpP(d, n.p).padEnd(18) + String(177 - (n.x.id * 7) % 30).padEnd(11) + capC(n.x).padEnd(12) + plat(n.x).replace(/^CISCO/, '').padEnd(10) + cdpP(n.x, n.xp)).join('\n')
}

function showLldp(d, detail) {
  if (!d.lldp) return '% LLDP is not enabled';
  const L = nbrLinks(d, 'lldp');
  if (detail) return L.map(n => '------------------------------------------------\nLocal Intf: ' + shP(d, n.p) + '\nChassis id: ' + mac(n.x, 0) + '\nPort id: ' + shP(n.x, n.xp) + '\nPort Description: ' + (n.x.desc?.[n.xp] || 'not advertised') + '\nSystem Name: ' + n.x.name + '\n\nTime remaining: 112 seconds\nSystem Capabilities: ' + (n.x.t == 'rt' ? 'R' : 'B') + '\nEnabled Capabilities: ' + (n.x.t == 'rt' ? 'R' : 'B') + '\n').join('\n') + '\nTotal entries displayed: ' + L.length;
  return 'Capability codes:\n    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device\n    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other\n\nDevice ID           Local Intf     Hold-time  Capability      Port ID\n' + L.map(n => n.x.name.padEnd(20) + shP(d, n.p).padEnd(15) + '120'.padEnd(11) + (n.x.t == 'rt' ? 'R' : 'B').padEnd(16) + shP(n.x, n.xp)).join('\n') + '\n\nTotal entries displayed: ' + L.length
}
/* MAC table */
function macRows(d) {
  const o = [];
  (d.macStatic || []).forEach(e => o.push({
    v: e.v,
    mac: e.mac,
    type: 'STATIC',
    port: e.p
  }));
  for (let p = 0; p < ports(d); p++)
    if (linked(d, p) && !d.sw?.[p]?.off) peers(d, p).forEach(([x, q, tag]) => {
      if (x !== d && x.t != 'sw') o.push({
        v: d.sw?.[p]?.mode == 'trunk' ? tag : d.sw?.[p]?.vlan || 1,
        mac: mac(x, q),
        type: 'DYNAMIC',
        port: p
      })
    });
  return o
}

function showMacTable(d, args) {
  let rows = macRows(d),
    r;
  const a = args.trim();
  if (/^count$/i.test(a)) {
    const dy = rows.filter(x => x.type == 'DYNAMIC').length;
    return 'Mac Address Table\n-------------------------------------------\n\nDynamic Address Count  :        ' + dy + '\nStatic  Address Count  :        ' + (rows.length - dy) + '\nTotal Mac Address Space Available: ' + (8192 - rows.length)
  }
  const w = a.split(/\s+/).filter(Boolean);
  for (let i = 0; i < w.length; i++) {
    const k = w[i].toLowerCase();
    if (k == 'dynamic') rows = rows.filter(x => x.type == 'DYNAMIC');
    else if (k == 'static') rows = rows.filter(x => x.type == 'STATIC');
    else if (k == 'vlan') rows = rows.filter(x => x.v == +w[++i]);
    else if (k.startsWith('int')) {
      const nm = (w[++i] || '').toLowerCase().replace(/^(fastethernet|fa)/, 'f').replace(/^(gigabitethernet|gi)/, 'g');
      rows = rows.filter(x => pname(d, x.port).toLowerCase() == nm)
    } else if (k == 'address') rows = rows.filter(x => x.mac == (w[++i] || '').toLowerCase())
  }
  return '          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n' + rows.map(x => String(x.v).padStart(4) + '    ' + x.mac + '    ' + x.type.padEnd(12) + shP(d, x.port)).join('\n') + '\nTotal Mac Addresses for this criterion: ' + rows.length
}
/* STP show extras */
function showStpRoot(d) {
  const o = ['                                        Root    Hello Max Fwd', 'Vlan                   Root ID          Cost    Time  Age Dly  Root Port', '---------------- -------------------- --------- ----- --- ---  ------------'];
  stpVlans(d).forEach(v => {
    const T = stpCalc(v);
    if (!T.sw.includes(d)) return;
    const root = dev(T.comp[d.id]),
      rp = T.rp[d.id];
    o.push(('VLAN' + String(v).padStart(4, '0')).padEnd(17) + ((stpPrio(root, v) + v) + ' ' + macOf(root, 0)).padEnd(21) + String(T.dist[d.id] || 0).padStart(9) + '    2   20  15  ' + (root === d ? '' : rp ? shP(d, rp.p) : ''))
  });
  return o.join('\n')
}

function showStpIf(d, nm) {
  const q = [...Array(ports(d)).keys()].find(p => pname(d, p).toLowerCase() == nm);
  if (q == null) return '% Invalid input detected at \'^\' marker.';
  const o = ['Vlan             Role Sts Cost      Prio.Nbr Type', '---------------- ---- --- --------- -------- --------------------------------'];
  stpVlans(d).forEach(v => {
    const T = stpCalc(v),
      r = stpRows(d, v, T).find(x => x.q == q);
    if (r) o.push(('VLAN' + String(v).padStart(4, '0')).padEnd(17) + r.role.padEnd(5) + r.st.padEnd(4) + '19'.padEnd(10) + ('128.' + (q + 1)).padEnd(9) + 'P2p' + (r.edge ? ' Edge' : ''))
  });
  return o.length > 2 ? o.join('\n') : 'No spanning tree instance exists.'
}

function showStpBlocked(d) {
  const o = ['Name                 Blocked Interfaces List', '-------------------- ------------------------------------'];
  let n = 0;
  stpVlans(d).forEach(v => {
    const T = stpCalc(v),
      b = stpRows(d, v, T).filter(r => r.st == 'BLK').map(r => shP(d, r.q));
    if (b.length) {
      n += b.length;
      o.push(('VLAN' + String(v).padStart(4, '0')).padEnd(21) + b.join(', '))
    }
  });
  o.push('', 'Number of blocked ports (segments) in the system : ' + n);
  return o.join('\n')
}
/* DHCP snooping / DAI */
const vlList = str => {
  const o = new Set();
  str.split(',').forEach(t => {
    const m = t.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (m)
      for (let i = +m[1]; i <= +(m[2] || m[1]); i++) o.add(i)
  });
  return o
};
const vlStr = set => rangeStr([...set].sort((a, b) => a - b));
const accVlan = (sw, c) => {
  for (const l of S.l) {
    const [
      [a, ap],
      [b, bp]
    ] = ends(l);
    if (a === sw && b === c) return sw.sw?.[ap]?.mode == 'trunk' ? 1 : sw.sw?.[ap]?.vlan || 1;
    if (b === sw && a === c) return sw.sw?.[bp]?.mode == 'trunk' ? 1 : sw.sw?.[bp]?.vlan || 1
  }
  return 1
};

function l2Path(a, b) {
  const prev = new Map([
      [a.id, null]
    ]),
    q = [a];
  while (q.length) {
    const u = q.shift();
    if (u === b) break;
    S.l.forEach(l => {
      const [
        [x, xp],
        [y, yp]
      ] = ends(l);
      let nx = null,
        ip = null;
      if (x === u) {
        nx = y;
        ip = yp
      } else if (y === u) {
        nx = x;
        ip = xp
      }
      if (!nx || prev.has(nx.id)) return;
      if (nx !== b && nx.t != 'sw') return;
      prev.set(nx.id, {
        u,
        in: ip
      });
      q.push(nx)
    })
  }
  if (!prev.has(b.id)) return null;
  const path = [];
  let c = b;
  while (prev.get(c.id)) {
    const e = prev.get(c.id);
    if (c !== b) path.unshift({
      sw: c,
      inPort: e.in
    });
    c = e.u
  }
  return path
}

function snoopBlock(client, server) {
  if (!S.d.some(x => x.snoop?.on)) return false;
  const path = l2Path(server, client);
  if (!path) return false;
  const dir = S.l.map(l => ends(l)).find(e => e.some(([x]) => x === client) && e.some(([x]) => x.t == 'sw'));
  const first = dir ? dir.find(([x]) => x.t == 'sw')[0] : null,
    v = first ? accVlan(first, client) : 1;
  return path.some(h => h.sw.snoop?.on && h.sw.snoop.vlans?.includes(v) && !h.sw.sw?.[h.inPort]?.strust)
}

function snoopBind(d) {
  const o = [];
  S.d.filter(x => x.t == 'pc' || x.t == 'sv').forEach(c => {
    const b = S.d.map(r => (r.binds || []).find(e => e.id == c.id)).find(Boolean);
    if (!b) return;
    S.l.forEach(l => {
      const [
        [a, ap],
        [bb, bp]
      ] = ends(l);
      const me = a === d && bb === c ? ap : bb === d && a === c ? bp : null;
      if (me == null) return;
      const v = d.sw?.[me]?.mode == 'trunk' ? 1 : d.sw?.[me]?.vlan || 1;
      if (d.snoop?.on && d.snoop.vlans?.includes(v)) o.push({
        mac: mac(c, 0).replace(/\./g, '').replace(/(..)(?=.)/g, '$1:').toUpperCase(),
        ip: b.ip,
        v,
        p: me
      })
    })
  });
  return o
}

function showSnoop(d) {
  const vs = d.snoop?.vlans ? vlStr(new Set(d.snoop.vlans)) : '';
  const o = ['Switch DHCP snooping is ' + (d.snoop?.on ? 'enabled' : 'disabled'), 'DHCP snooping is configured on following VLANs:', vs, 'DHCP snooping is operational on following VLANs:', d.snoop?.on ? vs : '', 'Insertion of option 82 is enabled', 'Verification of hwaddr field is enabled', '', 'Interface                  Trusted    Allow option    Rate limit (pps)', '-----------------------    -------    ------------    ----------------'];
  for (let q = 0; q < ports(d); q++) {
    const c = d.sw?.[q];
    if (c?.strust || c?.srate) o.push(ifLong(d, q).padEnd(27) + (c.strust ? 'yes' : 'no').padEnd(11) + (c.strust ? 'yes' : 'no').padEnd(16) + (c.srate || 'unlimited'))
  }
  return o.join('\n')
}

function showSnoopBind(d) {
  const B = snoopBind(d);
  return 'MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface\n------------------  ---------------  ----------  -------------  ----  -----------------\n' + B.map(b => b.mac.padEnd(20) + b.ip.padEnd(17) + '86391'.padEnd(12) + 'dhcp-snooping'.padEnd(15) + String(b.v).padEnd(6) + ifLong(d, b.p)).join('\n') + (B.length ? '\n' : '') + 'Total number of bindings: ' + B.length
}

function showDai(d) {
  const vs = d.dai?.vlans || [];
  return ['Source Mac Validation      : Disabled', 'Destination Mac Validation : Disabled', 'IP Address Validation      : Disabled', '', ' Vlan     Configuration    Operation   ACL Match          Static ACL', ' ----     -------------    ---------   ---------          ----------', ...vs.map(v => String(v).padStart(5) + '     Enabled          Active'), '', ' Vlan     ACL Logging      DHCP Logging      Probe Logging', ' ----     -----------      ------------      -------------', ...vs.map(v => String(v).padStart(5) + '     Deny             Deny              Off')].join('\n')
}

function showDaiIf(d) {
  const o = [' Interface        Trust State     Rate (pps)    Burst Interval', ' ---------------  -----------     ----------    --------------'];
  for (let q = 0; q < ports(d); q++)
    if (linked(d, q)) o.push(' ' + shP(d, q).padEnd(17) + (d.sw?.[q]?.atrust ? 'Trusted' : 'Untrusted').padEnd(16) + (d.sw?.[q]?.atrust ? 'None' : '15').padStart(10) + (d.sw?.[q]?.atrust ? 'N/A' : '1').padStart(19));
  return o.join('\n')
}
/* VTP */
function showVtp(d) {
  const v = d.vtp || {};
  return ['VTP Version capable             : 1 to 3', 'VTP version running             : ' + (v.ver || 1), 'VTP Domain Name                 : ' + (v.dom || ''), 'VTP Pruning Mode                : ' + (v.prune ? 'Enabled' : 'Disabled'), 'VTP Traps Generation            : Disabled', 'Device ID                       : ' + mac(d, 0), 'Configuration last modified by 0.0.0.0 at 3-1-93 00:00:00', 'Local updater ID is 0.0.0.0 (no valid interface found)', '', 'Feature VLAN:', '--------------', 'VTP Operating Mode                : ' + ({
    server: 'Server',
    client: 'Client',
    transparent: 'Transparent',
    off: 'Off'
  })[v.mode || 'server'], 'Maximum VLANs supported locally   : 255', 'Number of existing VLANs          : ' + vlanIds(d).length, 'Configuration Revision            : 0', 'MD5 digest                        : 0x57 0xCD 0x40 0x65 0x63 0x59 0x47 0xBD'].join('\n')
}
CMDS.push(['show', 'cdp', 'neighbors', 'detail'], ['show', 'cdp'], ['show', 'lldp', 'neighbors'], ['show', 'lldp', 'neighbors', 'detail'], ['show', 'lldp'], ['lldp', 'run'], ['no', 'lldp', 'run'], ['cdp', 'run'], ['no', 'cdp', 'run'], ['cdp', 'enable'], ['no', 'cdp', 'enable'], ['lldp', 'transmit'], ['lldp', 'receive'], ['show', 'mac', 'address-table', '*'], ['show', 'mac-address-table'], ['mac', 'address-table', 'static', '*', 'vlan', '*', 'interface', '*'], ['no', 'mac', 'address-table', 'static', '*', 'vlan', '*', 'interface', '*'], ['show', 'spanning-tree', 'root'], ['show', 'spanning-tree', 'interface', '*'], ['show', 'spanning-tree', 'blockedports'], ['show', 'interfaces', 'status', 'err-disabled'], ['show', 'vtp', 'status'], ['show', 'ip', 'default-gateway'], ['show', 'ip', 'dhcp', 'snooping'], ['show', 'ip', 'dhcp', 'snooping', 'binding'], ['show', 'ip', 'arp', 'inspection'], ['show', 'ip', 'arp', 'inspection', 'interfaces'], ['show', 'ip', 'arp', 'inspection', 'vlan', '*'], ['ip', 'dhcp', 'snooping'], ['no', 'ip', 'dhcp', 'snooping'], ['ip', 'dhcp', 'snooping', 'vlan', '*'], ['no', 'ip', 'dhcp', 'snooping', 'vlan', '*'], ['ip', 'dhcp', 'snooping', 'trust'], ['no', 'ip', 'dhcp', 'snooping', 'trust'], ['ip', 'dhcp', 'snooping', 'limit', 'rate', '*'], ['ip', 'dhcp', 'snooping', 'verify', 'mac-address'], ['ip', 'arp', 'inspection', 'vlan', '*'], ['no', 'ip', 'arp', 'inspection', 'vlan', '*'], ['ip', 'arp', 'inspection', 'trust'], ['no', 'ip', 'arp', 'inspection', 'trust'], ['ip', 'arp', 'inspection', 'validate', '*'], ['ip', 'arp', 'inspection', 'limit', 'rate', '*'], ['vtp', 'mode', '*'], ['vtp', 'domain', '*'], ['vtp', 'version', '*'], ['vtp', 'password', '*'], ['vtp', 'pruning'], ['show', 'users'], ['show', 'ip', 'access-lists'], ['show', 'ip', 'access-lists', '*'], ['show', 'ip', 'route', 'ospf'], ['show', 'ip', 'route', 'static'], ['show', 'ip', 'route', 'connected'], ['show', 'running-config', 'interface', '*']);
for (let i = NOOP.length - 1; i >= 0; i--)
  if (/^(lldp run|no lldp run|vtp |cdp run|no cdp run)/.test(NOOP[i].join(' '))) NOOP.splice(i, 1);
/* layer of extra() - priority order: 90-layers.js */
function cmdFiltersCdpSnooping(d, c, m, say, next) {
  if ((d.t == 'rt' || d.t == 'sw') && !m.ask) {
    let r;
    const cfg = m.m == 'c',
      inI = m.m == 'i',
      ok = () => {
        save();
        draw();
        return true
      };
    if (/^sh\w*\s+cdp$/i.test(c)) {
      say(d.nocdp ? '% CDP is not enabled' : 'Global CDP information:\n\tSending CDP packets every 60 seconds\n\tSending a holdtime value of 180 seconds\n\tSending CDPv2 advertisements is  enabled');
      return true
    }
    if (/^sh\w*\s+cdp\s+nei\w*(\s+det\w*)?$/i.test(c)) {
      say(showCdp(d, /det/i.test(c)));
      return true
    }
    if (/^sh\w*\s+lldp$/i.test(c)) {
      say(d.lldp ? 'Global LLDP Information:\n    Status: ACTIVE\n    LLDP advertisements are sent every 30 seconds\n    LLDP hold time advertised is 120 seconds' : '% LLDP is not enabled');
      return true
    }
    if (/^sh\w*\s+lldp\s+nei\w*(\s+det\w*)?$/i.test(c)) {
      say(showLldp(d, /det/i.test(c)));
      return true
    }
    if (cfg && /^cdp\s+run$/i.test(c)) {
      snap();
      delete d.nocdp;
      return ok()
    }
    if (cfg && /^no\s+cdp\s+run$/i.test(c)) {
      snap();
      d.nocdp = 1;
      return ok()
    }
    if (cfg && /^lldp\s+run$/i.test(c)) {
      snap();
      d.lldp = 1;
      return ok()
    }
    if (cfg && /^no\s+lldp\s+run$/i.test(c)) {
      snap();
      delete d.lldp;
      return ok()
    }
    if (inI && /^(no\s+)?cdp\s+enable$/i.test(c)) {
      snap();
      d.nocdpi = d.nocdpi || {};
      (m.range || [m.p]).forEach(p => {
        if (/^no/i.test(c)) d.nocdpi[p] = 1;
        else delete d.nocdpi[p]
      });
      return ok()
    }
    if (inI && /^lldp\s+(transmit|receive)$/i.test(c)) return true;
    if (d.t == 'sw') {
      if ((r = c.match(/^sh\w*\s+mac(?:\s+|-)address-table(?:\s+(.*))?$/i))) {
        say(showMacTable(d, r[1] || ''));
        return true
      }
      if ((r = c.match(/^mac\s+address-table\s+static\s+(\S+)\s+vlan\s+(\d+)\s+interface\s+(\S+)$/i)) && cfg) {
        const nm = r[3].toLowerCase().replace(/^(fastethernet|fa)/, 'f').replace(/^(gigabitethernet|gi)/, 'g'),
          q = [...Array(ports(d)).keys()].find(p => pname(d, p).toLowerCase() == nm);
        if (q == null || !/^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(r[1])) {
          say('% Invalid input detected at \'^\' marker.');
          return true
        }
        snap();
        d.macStatic = (d.macStatic || []).filter(e => e.mac != r[1].toLowerCase() || e.v != +r[2]);
        d.macStatic.push({
          mac: r[1].toLowerCase(),
          v: +r[2],
          p: q
        });
        return ok()
      }
      if ((r = c.match(/^no\s+mac\s+address-table\s+static\s+(\S+)\s+vlan\s+(\d+)/i)) && cfg) {
        snap();
        d.macStatic = (d.macStatic || []).filter(e => !(e.mac == r[1].toLowerCase() && e.v == +r[2]));
        return ok()
      }
      if (/^clear\s+mac\s+address-table/i.test(c)) return true;
      if (/^sh\w*\s+span\S*\s+root$/i.test(c)) {
        say(showStpRoot(d));
        return true
      }
      if ((r = c.match(/^sh\w*\s+span\S*\s+int\w*\s+(\S+)$/i))) {
        say(showStpIf(d, r[1].toLowerCase().replace(/^(fastethernet|fa)/, 'f').replace(/^(gigabitethernet|gi)/, 'g')));
        return true
      }
      if (/^sh\w*\s+span\S*\s+blockedports$/i.test(c)) {
        say(showStpBlocked(d));
        return true
      }
      if (/^sh\w*\s+int\w*\s+status\s+err\S*$/i.test(c)) {
        const L = [...Array(ports(d)).keys()].filter(p => d.sw?.[p]?.err);
        say(L.length ? 'Port      Name               Status       Reason               Err-disabled Vlans\n' + L.map(p => shP(d, p).padEnd(10) + (d.desc?.[p] || '').slice(0, 18).padEnd(19) + 'err-disabled ' + errReason(d.sw[p])).join('\n') : '');
        return true
      }
      if (/^sh\w*\s+vtp\s+status$/i.test(c)) {
        say(showVtp(d));
        return true
      }
      if (/^sh\w*\s+ip\s+default-gateway$/i.test(c)) {
        say(d.gw ? 'Default Gateway: ' + d.gw : '');
        return true
      }
      if (cfg && (r = c.match(/^vtp\s+(mode|domain|version|password|pruning)(?:\s+(\S+))?$/i))) {
        snap();
        d.vtp = d.vtp || {};
        const k = r[1].toLowerCase();
        if (k == 'mode') {
          if (!/^(server|client|transparent|off)$/i.test(r[2] || '')) {
            say('% Invalid input detected at \'^\' marker.');
            return true
          }
          d.vtp.mode = r[2].toLowerCase();
          say('Setting device to VTP ' + d.vtp.mode.charAt(0).toUpperCase() + d.vtp.mode.slice(1) + ' mode for VLANS.')
        } else if (k == 'domain') {
          d.vtp.dom = r[2];
          say('Changing VTP domain name to ' + r[2])
        } else if (k == 'version') d.vtp.ver = +r[2];
        else if (k == 'password') d.vtp.pass = r[2];
        else d.vtp.prune = true;
        return ok()
      }
      if (/^sh\w*\s+ip\s+dhcp\s+snoop\w*$/i.test(c)) {
        say(showSnoop(d));
        return true
      }
      if (/^sh\w*\s+ip\s+dhcp\s+snoop\w*\s+bind\w*$/i.test(c)) {
        say(showSnoopBind(d));
        return true
      }
      if (cfg && /^ip\s+dhcp\s+snooping$/i.test(c)) {
        snap();
        d.snoop = d.snoop || {
          vlans: []
        };
        d.snoop.on = true;
        return ok()
      }
      if (cfg && /^no\s+ip\s+dhcp\s+snooping$/i.test(c)) {
        snap();
        if (d.snoop) d.snoop.on = false;
        return ok()
      }
      if (cfg && (r = c.match(/^(no\s+)?ip\s+dhcp\s+snooping\s+vlan\s+(\S+)$/i))) {
        const set = vlList(r[2]);
        if (!set.size) {
          say('% Invalid input detected at \'^\' marker.');
          return true
        }
        snap();
        d.snoop = d.snoop || {
          on: false,
          vlans: []
        };
        const cur = new Set(d.snoop.vlans || []);
        set.forEach(v => r[1] ? cur.delete(v) : cur.add(v));
        d.snoop.vlans = [...cur].sort((a, b) => a - b);
        return ok()
      }
      if (inI && (r = c.match(/^(no\s+)?ip\s+dhcp\s+snooping\s+trust$/i))) {
        snap();
        (m.range || [m.p]).forEach(p => {
          d.sw[p] = d.sw[p] || {};
          if (r[1]) delete d.sw[p].strust;
          else d.sw[p].strust = true
        });
        return ok()
      }
      if (inI && (r = c.match(/^ip\s+dhcp\s+snooping\s+limit\s+rate\s+(\d+)$/i))) {
        snap();
        (m.range || [m.p]).forEach(p => {
          d.sw[p] = d.sw[p] || {};
          d.sw[p].srate = +r[1]
        });
        return ok()
      }
      if (cfg && /^ip\s+dhcp\s+snooping\s+verify/i.test(c)) return true;
      if (/^sh\w*\s+ip\s+arp\s+insp\w*$/i.test(c)) {
        say(showDai(d));
        return true
      }
      if (/^sh\w*\s+ip\s+arp\s+insp\w*\s+int\w*$/i.test(c)) {
        say(showDaiIf(d));
        return true
      }
      if (/^sh\w*\s+ip\s+arp\s+insp\w*\s+vlan\s+\d+$/i.test(c)) {
        say(showDai(d));
        return true
      }
      if (cfg && (r = c.match(/^(no\s+)?ip\s+arp\s+inspection\s+vlan\s+(\S+)$/i))) {
        const set = vlList(r[2]);
        if (!set.size) {
          say('% Invalid input detected at \'^\' marker.');
          return true
        }
        snap();
        d.dai = d.dai || {
          vlans: []
        };
        const cur = new Set(d.dai.vlans);
        set.forEach(v => r[1] ? cur.delete(v) : cur.add(v));
        d.dai.vlans = [...cur].sort((a, b) => a - b);
        return ok()
      }
      if (cfg && /^ip\s+arp\s+inspection\s+(validate|limit)/i.test(c)) return true;
      if (inI && (r = c.match(/^(no\s+)?ip\s+arp\s+inspection\s+trust$/i))) {
        snap();
        (m.range || [m.p]).forEach(p => {
          d.sw[p] = d.sw[p] || {};
          if (r[1]) delete d.sw[p].atrust;
          else d.sw[p].atrust = true
        });
        return ok()
      }
      if (inI && /^ip\s+arp\s+inspection\s+limit/i.test(c)) return true
    }
    if (/^sh\w*\s+users$/i.test(c)) {
      say('    Line       User       Host(s)              Idle       Location\n*  0 con 0                idle                 00:00:00\n\n  Interface    User               Mode         Idle     Peer Address');
      return true
    }
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgFiltersCdpSnooping(d, next) {
  let t = next(d);
  if (d.t != 'rt' && d.t != 'sw') return t;
  const L = t.split('\n'),
    g = [];
  if (d.nocdp) g.push('no cdp run');
  if (d.lldp) g.push('lldp run');
  if (d.t == 'sw') {
    if (d.vtp?.mode && d.vtp.mode != 'server') g.push('vtp mode ' + d.vtp.mode);
    if (d.vtp?.dom) g.push('vtp domain ' + d.vtp.dom);
    if (d.vtp?.ver && d.vtp.ver != 1) g.push('vtp version ' + d.vtp.ver);
    if (d.snoop?.on) g.push('ip dhcp snooping');
    if (d.snoop?.vlans?.length) g.push('ip dhcp snooping vlan ' + vlStr(new Set(d.snoop.vlans)));
    if (d.dai?.vlans?.length) g.push('ip arp inspection vlan ' + vlStr(new Set(d.dai.vlans)));
    (d.macStatic || []).forEach(e => g.push('mac address-table static ' + e.mac + ' vlan ' + e.v + ' interface ' + pname(d, e.p)))
  }
  const per = q => [d.nocdpi?.[q] && ' no cdp enable', d.sw?.[q]?.strust && ' ip dhcp snooping trust', d.sw?.[q]?.srate && ' ip dhcp snooping limit rate ' + d.sw[q].srate, d.sw?.[q]?.atrust && ' ip arp inspection trust'].filter(Boolean);
  const out = [],
    seen = new Set(),
    nameOf = {};
  for (let q = 0; q < ports(d); q++) nameOf['interface ' + pname(d, q)] = q;
  let gi = L.findIndex(l => /^interface /.test(l));
  if (gi < 0) gi = L.length;
  L.forEach((l, i) => {
    if (i == gi && g.length) out.push(...g);
    out.push(l);
    if (nameOf[l] != null) {
      seen.add(nameOf[l]);
      out.push(...per(nameOf[l]))
    }
  });
  if (gi >= L.length && g.length) out.push(...g);
  const miss = [];
  for (let q = 0; q < ports(d); q++)
    if (!seen.has(q)) {
      const x = per(q);
      if (x.length) miss.push('interface ' + pname(d, q), ...x)
    }
  if (miss.length) {
    let at = out.length,
      li = -1;
    out.forEach((l, i) => {
      if (/^interface /.test(l)) li = i
    });
    if (li >= 0) {
      at = li + 1;
      while (at < out.length && /^ /.test(out[at])) at++
    }
    out.splice(at, 0, ...miss)
  }
  return out.join('\n')
}
/* layer of helpModes() - priority order: 90-layers.js */
function helpModesFiltersCdpSnooping(j, next) {
  const t = j.replace(/^no /, '');
  if (/^(ip dhcp snooping (trust|limit)|ip arp inspection (trust|limit)|cdp enable|lldp (transmit|receive))/.test(t)) return ['i'];
  return next(j)
}
/* layer of helpOK() - priority order: 90-layers.js */
function helpOKFiltersCdpSnooping(j, d, next) {
  if (/^(no )?(ip dhcp snooping|ip arp inspection|mac address-table|show (ip dhcp snooping|ip arp inspection|mac|vtp|interfaces status err|spanning-tree (root|interface|blockedports)))/.test(j)) return d.t == 'sw';
  if (/^show ip (route (ospf|static|connected)|nat)/.test(j)) return d.t == 'rt';
  return next(j, d)
}
