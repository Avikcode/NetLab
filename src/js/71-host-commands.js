/* Command prompt of the PC and the server (Windows style): ipconfig, netstat, route, getmac, nslookup, ping/tracert options... */
const HMAC = d => mac(d, 0).replace(/\./g, '').replace(/(..)(?=.)/g, '$1-').toUpperCase();
/* ping -n 2 -l 1000 X / tracert -d X: the options are accepted, the target is what counts */
function hostLine(d, line) {
  if (d.t != 'pc' && d.t != 'sv') return line;
  let c = line.trim();
  if (/^ping\s/i.test(c)) c = c.replace(/\s-(n|l|i|w|S)\s+\S+(?=\s)/g, (x, o) => (o == 'n' && (modes[d.id] = modes[d.id] || { m: '>', p: 0 }, modes[d.id].pn = Math.min(20, +x.match(/\d+$/)?.[0] || 4)), '')).replace(/\s-(4|6|a|f)(?=\s)/g, '').replace(/\slocalhost$/i, ' 127.0.0.1');
  if (/^(tracert|pathping)\s/i.test(c)) c = c.replace(/^pathping/i, 'tracert').replace(/\s-[hw]\s+\d+(?=\s)/g, '').replace(/\s-(d|4|6|n)(?=\s)/g, '');
  return c
}
const cableOf = d => S.l.find(l => l.a == d.id || l.b == d.id);
/* layer of run() - priority order: 90-layers.js */
function runHost(d, line, next) {
  if (modes[d.id]) delete modes[d.id].pn;
  /* the computer itself (loopback): works even without a cable or an address */
  const lb = (d.t == 'pc' || d.t == 'sv') && !modes[d.id]?.rem && !modes[d.id]?.rs && line.trim().match(/^ping\s+(127\.\d+\.\d+\.\d+|localhost|::1)$/i);
  if (lb) {
    const a = /^loc/i.test(lb[1]) ? '127.0.0.1' : lb[1];
    out(d, promptText(d) + ' ' + line.trim() + '\n\nPinging ' + a + ' with 32 bytes of data:\n' + ('Reply from ' + a + ': ' + (a == '::1' ? 'time<1ms' : 'bytes=32 time<1ms TTL=128') + '\n').repeat(4) + '\nPing statistics:\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)\n');
    return prompt_()
  }
  return next(d, modes[d.id]?.rem || modes[d.id]?.rs || modes[d.id]?.ask ? line : hostLine(d, line))
}
const HOSTHELP = `ipconfig [/all | /renew | /release | /flushdns | /displaydns | /renew6]
ping [-t] [-n count] IP|name
tracert IP|name
arp -a | arp -d
nslookup name
netstat [-a | -n | -r]
route print
getmac
hostname
telnet IP
ssh -l user IP
ver, cls, help`;
/* layer of extra() - priority order: 90-layers.js */
function cmdHost(d, c, m, say, next) {
  if (d.t != 'pc' && d.t != 'sv' || m.ask || m.rem || m.rs) return next(d, c, m, say);
  const f = iface(d, 0), t = c.replace(/\s+/g, ' ').toLowerCase(), up = f.ip && portUp(d, 0), net = f.ip && f.mask && num(f.mask) != null ? [24, 16, 8, 0].map(s => ((num(f.ip) & num(f.mask)) >>> 0) >>> s & 255).join('.') : '';
  const ok = s => { if (s) say(s); return true };
  if (t == 'help' || t == '?') return ok(HOSTHELP);
  if (t == 'hostname') return ok(d.name);
  if (t == 'ver') return ok('Microsoft Windows [Version 10.0.19045.3803]');
  if (t == 'whoami') return ok(d.name.toLowerCase() + '\\user');
  if (t == 'exit') return ok();
  if (/^getmac( \/v)?$/.test(t)) return ok('Physical Address    Transport Name\n=================== ==========================================================\n' + HMAC(d) + '   \\Device\\Tcpip_{NETLAB-0}');
  if (t == 'ipconfig /flushdns') return ok('Windows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.');
  if (t == 'ipconfig /displaydns') return ok('Windows IP Configuration\n');
  if (t == 'ipconfig /release6') { snap(); d.ip6 = ''; d.gw6 = ''; save(); draw(); return ok('Windows IP Configuration\n') }
  if (/^ipconfig \/(\?|help)$/.test(t)) return ok('USAGE: ipconfig [/all | /renew | /release | /renew6 | /release6 | /flushdns | /displaydns]');
  if (t == 'ipconfig' || t == 'ipconfig /all') {
    const all = t.length > 8, r = (k, v) => '   ' + (k + ' ').padEnd(36, '. ').slice(0, 36) + ': ' + v, no = !cableOf(d), v6 = d.ip6 || d.gw6;
    return ok('Windows IP Configuration\n' + (all ? '\n' + r('Host Name', d.name) + '\n' : '') + '\nEthernet adapter Ethernet0:\n\n' + [...(no && !f.ip ? [r('Media State', 'Media disconnected')] : []),
      ...(all ? [r('Physical Address', HMAC(d)), r('DHCP Enabled', d.dhcpOn ? 'Yes' : 'No')] : []), ...(d.ip6 ? [r('IPv6 Address', d.ip6)] : []), ...(v6 ? [r('Link-local IPv6 Address', ll6(d, 0).toLowerCase())] : []),
      r('IPv4 Address', f.ip || ''), r('Subnet Mask', f.ip ? f.mask : ''), r('Default Gateway', [d.gw6, d.gw].filter(Boolean).join('\n' + ' '.repeat(41))), ...(all ? [r('DNS Servers', d.dns || '')] : [])].join('\n'))
  }
  let r;
  if (r = t.match(/^ipconfig (\d\S*) (\S+)(?: (\S+))?$/)) {
    if ([r[1], r[2], ...(r[3] ? [r[3]] : [])].some(x => num(x) == null)) return ok('Invalid IP address, mask or gateway');
    if (hostIpErr(r[1], r[2])) return ok(hostIpErr(r[1], r[2]));
    snap(); f.ip = r[1]; f.mask = r[2]; if (r[3]) d.gw = r[3]; d.dhcpOn = false; save(); draw(); return ok()
  }
  if (/^netstat( -[anobr]+| -r)?$/.test(t) && !/-\w*r/.test(t)) return ok('Active Connections\n\n  Proto  Local Address          Foreign Address        State' + (/-\w*[an]/.test(t) && d.t == 'sv' && f.ip ? ['80', '443', '53'].map(p => '\n  TCP    ' + (f.ip + ':' + p).padEnd(23) + '0.0.0.0:0              LISTENING').join('') : ''));
  if (t == 'netstat -r' || /^route print( -4)?$/.test(t)) {
    const row = (a, b, g, i, k) => a.padStart(17) + b.padStart(17) + g.padStart(17) + i.padStart(17) + String(k).padStart(7), L = [];
    if (up && d.gw) L.push(row('0.0.0.0', '0.0.0.0', d.gw, f.ip, 25));
    L.push(row('127.0.0.0', '255.0.0.0', 'On-link', '127.0.0.1', 331), row('127.0.0.1', '255.255.255.255', 'On-link', '127.0.0.1', 331));
    if (up && net) L.push(row(net, f.mask, 'On-link', f.ip, 281), row(f.ip, '255.255.255.255', 'On-link', f.ip, 281));
    const b = '===========================================================================';
    return ok(b + '\nInterface List\n  1...' + HMAC(d).replace(/-/g, ' ') + ' ......FastEthernet0\n' + b + '\n\nIPv4 Route Table\n' + b + '\nActive Routes:\nNetwork Destination        Netmask          Gateway       Interface  Metric\n' + L.join('\n') + '\n' + b)
  }
  if (t == 'nslookup') return ok('Default Server:  ' + (d.dns ? 'UnKnown\nAddress:  ' + d.dns : 'UnKnown\nAddress:  0.0.0.0') + '\n\nרמז: כותבים nslookup ואז את השם, למשל nslookup www.lab.com');
  return next(d, c, m, say)
}
