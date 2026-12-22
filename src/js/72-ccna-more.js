/* ===== CCNA commands, part 3 (tests/ccna_labs.py): what the course labs use besides 68/69. Same table format (67-ccna-grammar.js) ===== */
Object.assign(CMODE, { ognet: 'config-network-group', ogsvc: 'config-service-group', ptp: 'ca-trustpoint', kronp: 'config-kron-policy', krono: 'config-kron-occurrence', isag: 'config-isakmp-group', isapr: 'conf-isa-prof', cdyn: 'config-crypto-map', ckr: 'conf-keyring', pmt: 'config-profile', sip: 'config-sip-ua', gw: 'config-gateway', ctl: 'config-controller', srvi: 'config-if-srv', ccfg: 'cfg-call-home', red: 'config-red', bfdt: 'config-bfd' });
cTable(`
@c A
ip domain-lookup source-interface! IF
ip domain lookup {nsap|source-interface IF}
ip name-server X:X::X [X:X::X]
ip host WORD! A.B.C.D A.B.C.D [A.B.C.D] => hostMany
no snmp-server
snmp-server! => snmpOff
ip ssh dh min size! {1024|2048|4096}
ip ssh server algorithm {encryption|mac|kex|hostkey|authentication}! LINE
ip ssh client algorithm {encryption|mac|kex}! LINE
ip ssh {pubkey-chain|logging events}
ip ssh maxstartups! <2-128>
^crypto key generate {ec|dsa} [LINE]
crypto pki trustpoint WORD > ptp
secure {boot-image|boot-config}
boot config! WORD
ip rcmd {rcp-enable|rsh-enable}
ip icmp rate-limit unreachable! [<1-4294967295>]
ip icmp redirect! {host|subnet}
access-list <700-799> {permit|deny} MAC [MAC]
object-group network WORD > ognet
object-group service WORD [{tcp|udp|tcp-udp}] > ogsvc
kron policy-list WORD > kronp
kron occurrence WORD {at|in} LINE > krono
file prompt! {alert|noisy|quiet}
^hw-module LINE
{warm-reboot|subscriber templating}
call-home > ccfg
license udi pid LINE
platform LINE
diagnostic LINE
@x:ognet A
{host A.B.C.D|A.B.C.D A.B.C.D|range A.B.C.D A.B.C.D|group-object WORD|any}
description! LINE
@x:ogsvc A
{ip|icmp|tcp|udp|tcp-udp} [LINE]
group-object WORD
description! LINE
@x:ptp A
enrollment! {selfsigned|terminal|url WORD}
subject-name! LINE
revocation-check! {none|crl|ocsp}
rsakeypair! WORD
@x:kronp A
cli LINE
@x:krono A
policy-list WORD
@x:ccfg A
{contact-email-addr|profile|active|destination} [LINE]
@l A
flowcontrol! {none|hardware|software}
@c R
spanning-tree extend system-id
ip dhcp bootp ignore
ip route A.B.C.D A.B.C.D dhcp
ip route vrf WORD LINE
ip route A.B.C.D A.B.C.D {loopback|tunnel|dialer|port-channel} <0-2147483647> [LINE]
ip static route bfd IF A.B.C.D
ipv6 neighbor X:X::X IF MAC
ip nat inside source static A.B.C.D interface IF
ip nat inside destination list WORD pool WORD
ip nat translation {timeout|tcp-timeout|udp-timeout|icmp-timeout|dns-timeout|syn-timeout|finrst-timeout}! {never|<0-536870>}
ip nat log translations syslog
router ospfv3 <1-65535> > isis
ip pim {bsr-candidate|rp-candidate}! LINE
ip community-list LINE
crypto isakmp key {0|6} WORD address A.B.C.D [A.B.C.D]
crypto isakmp keepalive! <10-3600> [LINE]
crypto isakmp nat keepalive! <5-3600>
crypto isakmp identity! {address|hostname|dn}
crypto isakmp profile WORD > isapr
crypto isakmp client configuration group WORD > isag
crypto dynamic-map WORD <1-65535> > cdyn
crypto map WORD <1-65535> ipsec-isakmp dynamic WORD
crypto map WORD local-address! IF
crypto keyring WORD > ckr
ip sla reaction-configuration <1-2147483647>! LINE
ip sla enable reaction-alerts
track <1-1000> rtr <1-2147483647> [{reachability|state}] > track
parameter-map type inspect WORD > pmt
ip inspect {log drop-pkt|tcp LINE|udp LINE|audit-trail}
ip ips LINE
ip nbar custom LINE
voice service voip > sip
gateway > gw
sip-ua > sip
chat-script WORD LINE
controller LINE > ctl
mpls ip
mpls label LINE
bfd-template {single-hop|multi-hop} WORD > bfdt
ip domain round-robin
~ip dns server
ip tcp window-size! <0-1073741823>
ip tcp {path-mtu-discovery|selective-ack|timestamp|ecn}
ip tcp mss! <68-10000>
ip options! {drop|ignore}
ip cef load-sharing algorithm! LINE
@x:isag R
{key|dns|wins|domain|pool|acl|netmask|max-users|max-logins}! LINE
{save-password|include-local-lan|pfs}
@x:isapr R
{keyring|match|isakmp|client|virtual-template|description|set} LINE
@x:cdyn R
match address! WORD
set {transform-set|pfs|security-association|peer|isakmp-profile}! LINE
reverse-route
@x:ckr R
pre-shared-key address A.B.C.D [A.B.C.D] key WORD
@x:pmt R
{max-incomplete|one-minute|tcp|udp|audit-trail|alert|sessions|dns-timeout|icmp}! LINE
@x:sip R
{allow-connections|sip-server|registrar|authentication|sip|h323|fax} [LINE]
@x:gw R
timer LINE
@x:ctl R
{channel-group|framing|linecode|clock|pri-group|description}! LINE
@x:bfdt R
{interval|authentication}! LINE
@x:track L
delay down <0-180> up <0-180>
object <1-1000> weight <0-255>
threshold {weight|percentage|metric} LINE
@x:pmapc A
drop log
@i R
.ip address dhcp
ip address dhcp {hostname WORD|client-id IF} => ipDhcpH
ip unnumbered! IF
ip ospf ttl-security hops! <1-254>
ip ospf <1-65535> area WORD secondaries none
ip rip triggered
ip eigrp <1-65535>
~ip next-hop-self eigrp <1-65535>
ip nat enable
ip tcp intercept
ip route-cache {flow|cef|same-interface|policy}
ip verify unicast reverse-path [WORD]
ip dhcp client {client-id IF|hostname WORD|lease LINE|request LINE}
ip dhcp relay information trusted
ipv6 nd {suppress-ra|dad attempts! <0-600>|prefix default LINE|autoconfig LINE|ns-interval! <1000-3600000>|reachable-time! <0-3600000>}
ipv6 address WORD X:X::X/P
ipv6 dhcp client pd WORD
ipv6 verify unicast LINE
ipv6 inspect WORD {in|out}
standby use-bia
standby [<0-4095>] follow WORD
vrrp <1-255> address-family {ipv4|ipv6}
~cdp log mismatch duplex
cdp tlv LINE
rate-limit {input|output} LINE
{priority-group|custom-queue-list|bridge-group} <1-255>
{random-detect|fair-queue} [LINE]
crypto ipsec LINE
service-policy type LINE
service instance <1-4000> ethernet > srvi
plim LINE
{full-duplex|half-duplex} => duplexOld
dot1x {pae {authenticator|supplicant|both}|credentials WORD}
mpls {ip|mtu <64-65535>}
@x:srvi R
{encapsulation|rewrite|bridge-domain} LINE
@r:ospf L
area WORD sham-link A.B.C.D A.B.C.D [LINE]
area WORD virtual-link A.B.C.D authentication [message-digest]
area WORD virtual-link A.B.C.D {message-digest-key|authentication-key} LINE
default-information originate route-map WORD
distance <1-255> A.B.C.D A.B.C.D [WORD]
distribute-list prefix WORD {in|out} [IF]
{nsr|discard-route {internal|external}|mpls ldp sync|mpls traffic-eng LINE}
{domain-id|domain-tag|priority}! WORD
limit retransmissions LINE
queue-depth {hello|update} LINE
redistribute {bgp|ospf|isis} WORD [LINE]
redistribute maximum-prefix! <1-4294967295>
redistribute {static|connected|rip|eigrp <1-65535>} subnets route-map WORD
redistribute {static|connected|rip|eigrp <1-65535>} route-map WORD [LINE]
@c S
ip dhcp snooping glean
macro global LINE
@i S
.switchport port-security aging time <0-1440>
switchport port-security aging time <0-1440> type {absolute|inactivity} => agingT
switchport trunk pruning vlan! {none|VLANS|add VLANS|remove VLANS|except VLANS}
switchport voice detect cisco-phone [full-duplex]
switchport vlan mapping LINE
channel-group <1-48> mode {active|passive|on|desirable|auto} force => chSil
lacp {max-bundle! <1-8>|fast-switchover}
pagp learn-method! {aggregation-port|physical-port}
dot1x {max-reauth-req|max-req}! <1-10>
authentication {control-direction {in|both}|fallback WORD|timer {reauthenticate|inactivity|restart} WORD}
ip admission WORD
queue-set! <1-2>
srr-queue bandwidth limit! <10-90>
mls qos {vlan-based|dscp-mutation WORD}
ip igmp {max-groups! <0-4294967294>|filter <1-4294967295>}
ip device tracking maximum! <0-65535>
~vtp
snmp trap mac-notification {added|removed}
{small-frame violation-rate|errdisable timeout interval}! <1-10000>
udld disable
l2protocol-tunnel [LINE]
media-type! {sfp|rj45|auto-select}
`);
CX.hostMany = X => X.no ? undefined : (X.go(['ip', 'host', X.w[2], X.w[3]].join(' ')), true);
CX.snmpOff = X => { if (!X.no) return X.say('% Incomplete command.'), true; snap(); xcDel(X.d, '', 'snmp-server'); if (X.d.xc?.['']) X.d.xc[''] = X.d.xc[''].filter(l => !/^snmp-server/.test(l)); if (X.d.snmp) delete X.d.snmp; return X.ok() };
CX.ipDhcpH = X => 'ip address dhcp';
CX.duplexOld = X => X.no ? 'no duplex' : 'duplex ' + X.w[0].split('-')[0];
CX.agingT = X => { if (X.no) return; X.go('switchport port-security aging time ' + X.w[4]); X.go('switchport port-security aging type ' + X.w[6]); return true };

/* show ip dhcp binding / pool as IOS prints them (routers and the 3650) */
const dhcpHead = 'Bindings from all pools not associated with VRF:\nIP address          Client-ID/              Lease expiration        Type\n                    Hardware address/\n                    User name';
function dhcpRow(b) {
  const x = S.d.find(y => y.id == b.id), id = x ? '01' + mac(x, typeof b.p == 'number' ? b.p : 0).replace(/\./g, '') : '', t = new Date(Date.now() + 864e5), p2 = n => String(n).padStart(2, '0');
  return b.ip.padEnd(20) + (id.match(/.{1,4}/g) || []).join('.').padEnd(24) + (MON[t.getMonth()] + ' ' + p2(t.getDate()) + ' ' + t.getFullYear() + ' ' + p2(t.getHours() % 12 || 12) + ':' + p2(t.getMinutes()) + ' ' + (t.getHours() < 12 ? 'AM' : 'PM')).padEnd(24) + 'Automatic'
}
function dhcpPoolTxt(d, q) {
  const a = num(q.net) & num(q.mask), n = q.net && q.mask ? (~num(q.mask) >>> 0) - 1 : 0, ip = v => [24, 16, 8, 0].map(s => v >>> s & 255).join('.'), L = (d.binds || []).filter(b => n && (num(b.ip) & num(q.mask)) === a).length, k = (s, v) => ' ' + s.padEnd(31) + ': ' + v;
  return 'Pool ' + q.name + ' :\n' + [k('Utilization mark (high/low)', '100 / 0'), k('Subnet size (first/next)', '0 / 0'), k('Total addresses', n), k('Leased addresses', L), k('Pending event', 'none')].join('\n') + (n > 0 ? '\n 1 subnet is currently in the pool :\n Current index        IP address range                    Leased addresses\n ' + ip((a >>> 0) + 1 + L).padEnd(21) + (ip((a >>> 0) + 1).padEnd(17) + '- ' + ip((a >>> 0) + n)).padEnd(36) + L : '\n 0 subnet is currently in the pool :')
}
const dhcpShow = {
  'show ip dhcp binding [A.B.C.D]': (d, w) => dhcpHead + '\n' + (d.binds || []).filter(b => !w[4] || b.ip == w[4]).map(dhcpRow).join('\n'),
  'show ip dhcp pool [WORD]': (d, w) => (d.pools || []).filter(q => !w[4] || q.name == w[4]).map(q => dhcpPoolTxt(d, q)).join('\n\n') || null
};
/* interface Vlan1 always exists on a switch */
function vlanIp(d, v) {
  if (v == 1 && !d.svi?.[1]) return 'Vlan1 is administratively down, line protocol is down\n  Internet protocol processing disabled';
  return d.svi?.[v] ? ipIfBlock(d, 'v' + v) : "% Invalid input detected at '^' marker."
}
const cNone = () => null, cAgain = f => (d, w, X) => { const s = f(w); return s == null ? null : X.next(d, s, X.m, X.say) && null };
cShows('A', {
  'show cdp neighbors IF [detail]': (d, w) => {
    const p = keyOfNm(d, w[3]), n = pname(d, p), o = cOut(d, 'show cdp neighbors' + (w[4] ? ' detail' : ''));
    if (w[4]) return o.split(/(?=^-{5,})/m).filter(b => b.includes('Interface: ' + ifLong(d, p)) || new RegExp('Interface: ' + n + '\\b').test(b)).join('');
    const L = o.split('\n'), h = L.findIndex(l => /^Device ID/.test(l)), sh = [n, n.replace(/^g/, 'Gi').replace(/^f/, 'Fa'), n.replace(/^g/, 'Gig ').replace(/^f/, 'Fas ')];
    return h < 0 ? o : L.slice(0, h + 1).concat(L.slice(h + 1).filter(l => sh.some(s => new RegExp(s.replace('/', '\\/') + '\\s').test(l)))).join('\n')
  },
  'show interfaces IF description': (d, w) => { const L = cOut(d, 'show interfaces description').split('\n'), p = keyOfNm(d, w[2]), n = pname(d, p); return [L[0], ...L.slice(1).filter(l => [n, n.replace(/^g/, 'Gi'), n.replace(/^f/, 'Fa')].includes(l.split(/\s+/)[0]))].join('\n') },
  'clear interface IF': cNone, 'show protocols IF': (d, w) => { const p = keyOfNm(d, w[2]), f = d.if[p], u = cUp(d, p); return ifLong(d, p) + ' is ' + (u ? 'up' : 'down') + ', line protocol is ' + (u ? 'up' : 'down') + (f?.ip ? '\n  Internet address is ' + f.ip + '/' + maskBits(f.mask) : '') },
  'show ntp information': () => 'Ntp Software Name     :      Cisco-ntpv4\nNtp Software Version  :      Cisco-ntpv4-1.0\nNtp Software Vendor   :      CISCO\nNtp System Type       :      Cisco IOS',
  'show crypto key mypubkey all': cAgain(() => 'show crypto key mypubkey rsa'), 'show secure bootset': d => xcHas(d, '', 'secure boot-image') || xcHas(d, '', 'secure boot-config') ? 'IOS resilience router id NETLAB\n\nIOS image resilience version 15.1 activated' : '%IOS image and configuration resilience is not active',
  'show redundancy': () => 'Redundancy is not enabled on this platform', 'show {usbflash0:|usb0:}': () => '%Error opening usbflash0:/ (No such device)',
  '{mkdir|rmdir|cd} [WORD]': cNone, 'rename WORD WORD': (d, w) => { const a = w[1].replace(/^flash:\/?/, ''), b = w[2].replace(/^flash:\/?/, ''); if (d.files?.[a] == null) return '%Error renaming ' + w[1] + ' (No such file)'; snap(); d.files[b] = d.files[a]; delete d.files[a]; save(); return null },
  'show running-config view full': (d) => cOut(d, 'show running-config'), 'show errdisable flap-values': () => 'ErrDisable Reason    Flaps    Time (sec)\n-----------------    ------   ----------\npagp-flap              3       30\ndtp-flap               3       30\nlink-flap              5       10',
  'configure {memory|network}': cNone, 'show {tcp|udp}': d => 'Proto               Remote      Port      Local       Port  In Out  Stat TTY OutputIF',
  'show calendar': d => cOut(d, 'show clock').replace(/^\*?/, ''), 'calendar set LINE': cNone, 'clock {update-calendar|read-calendar}': cNone
}, '#');
cShows('R', {
  'show ip route bgp': () => null, 'show ipv6 route eigrp': () => null, 'show ipv6 route {local|summary}': (d, w) => { const o = cOut(d, 'show ipv6 route'), L = o.split('\n'); if (w[3] == 'local') return L.filter((l, i) => !/^[A-KM-Z]+ +\S+:/.test(l) && !(/^ +via/.test(l) && !/^L /.test(L[i - 1] || ''))).join('\n'); const n = k => L.filter(l => new RegExp('^' + k + ' ').test(l)).length; return 'IPv6 routing table name is default(0) global scope - ' + ['C', 'L', 'S', 'O'].reduce((s, k) => s + n(k), 0) + ' entries\nRoute Source    Networks\nconnected       ' + n('C') + '\nlocal           ' + n('L') + '\nstatic          ' + n('S') + '\nospf 1          ' + n('O') },
  'show ipv6 general-prefix': d => xcL(d, '').filter(l => /^ipv6 general-prefix /.test(l)).map(l => { const w = l.split(' '); return 'IPv6 Prefix ' + w[2] + ', acquired via Manual configuration\n  ' + w[3] }).join('\n') || null, 'clear ipv6 route {*|WORD}': cNone,
  'show ip eigrp topology WORD': d => cOut(d, 'show ip eigrp topology'), 'show ip eigrp <1-65535> {topology|neighbors|interfaces}': (d, w) => cOut(d, 'show ip eigrp ' + w[4]), 'show ip eigrp accounting': d => 'EIGRP-IPv4 Accounting for AS(' + (d.eigrp?.as || 0) + ')', 'show ip rip neighbors': cNone,
  'show vrrp all': d => cOut(d, 'show vrrp'),
  'show ip helper-address': d => 'Interface            Helper-Address  VPN VRG Name     VRG State', 'show ip nat nvi {translations|statistics}': cNone, 'show ip bgp neighbors A.B.C.D {advertised-routes|routes|received-routes}': cNone,
  'show crypto engine connections active': () => 'Crypto Engine Connections\n\n   ID  Type    Algorithm           Encrypt  Decrypt LastSeqN IP-Address', 'show crypto pki {certificates|trustpoints}': cNone,
  'show ip interface {tunnel|dialer} <0-2147483647>': (d, w) => { const n = cIfName(d, w[3] + w[4]); return xcL(d, '').includes('interface ' + n) ? n + ' is down, line protocol is down' + (xcHas(d, 'interface ' + n, 'ip address') ? '\n  Internet address is ' + xcHas(d, 'interface ' + n, 'ip address').split(' ').slice(2).join(' ') : '\n  Internet protocol processing disabled') : "% Invalid input detected at '^' marker." },
  'show {dialer|c2900|c1900}': cNone, 'show policy-map type inspect [zone-pair] [sessions]': cNone, 'show ip inspect {sessions|config|all}': cNone, 'show ip flow interface': d => cPorts(d).filter(p => xcL(d, 'interface ' + pname(d, p)).some(l => /^ip flow /.test(l))).map(p => ifLong(d, p) + '\n  ' + xcL(d, 'interface ' + pname(d, p)).filter(l => /^ip flow /.test(l)).join('\n  ')).join('\n') || null,
  'show ip multicast': d => '  Multicast Routing: ' + (xcHas(d, '', 'ip multicast-routing') ? 'enabled' : 'disabled') + '\n  Multicast Multipath: disabled', 'show ip pim rp mapping': () => 'PIM Group-to-RP Mappings', 'show controllers': d => cPorts(d).map(p => 'Interface ' + ifLong(d, p) + '\n  Hardware is iGbE onboard').join('\n'),
  'show ip sla application': () => '        IP Service Level Agreements\nVersion: Round Trip Time MIB 2.2.0, Infrastructure Engine-III', 'show ip cef IF': (d, w) => { const n = ifLong(d, keyOfNm(d, w[3])), L = cOut(d, 'show ip cef').split('\n'); return [L[0], ...L.slice(1).filter(l => l.includes(n))].join('\n') }, 'show ip cef summary': d => 'IPv4 CEF is enabled and running\nVRF Default\n ' + (cOut(d, 'show ip cef').split('\n').filter(l => /^\d/.test(l)).length) + ' prefixes', 'show bfd neighbors [details]': cNone, 'show ip admission {cache|configuration}': cNone
}, 'e');
cShows('S', {
  'show ip arp vlan <1-4094>': d => cOut(d, 'show ip arp'),
  'show port-security interface IF address': (d, w) => { const L = cOut(d, 'show port-security address').split('\n'), n = pname(d, keyOfNm(d, w[3])), f = n.replace(/^f/, 'Fa').replace(/^g/, 'Gi'); return L.filter(l => !/\d{4}\.|[0-9a-f]{4}\.[0-9a-f]{4}/i.test(l) || new RegExp('\\b(' + n + '|' + f + ')\\b').test(l)).join('\n') },
  'clear {mac address-table|mac-address-table}': cAgain(() => 'clear mac address-table dynamic'), 'clear mac-address-table dynamic': cAgain(() => 'clear mac address-table dynamic'),
  'show spanning-tree mst interface IF': (d, w) => pname(d, keyOfNm(d, w[4])) + ' of MST0 is designated forwarding\nEdge port: no             (default)        port guard : none        (default)\nLink type: point-to-point (auto)           bpdu filter: disable     (default)\nBoundary : internal                        bpdu guard : disable     (default)',
  'show vtp {devices|interface}': (d, w) => w[2] == 'devices' ? 'Retrieving information from the VTP domain. Waiting for 5 seconds.' : 'Interface            VTP Status\n------------------------------------\n' + cPorts(d).map(p => ifLong(d, p).padEnd(21) + 'enabled').join('\n'),
  'show arp access-list [WORD]': d => xcL(d, '').filter(l => /^arp access-list /.test(l)).map(l => 'ARP access list ' + l.split(' ')[2] + '\n' + xcL(d, l).map(x => '    ' + x).join('\n')).join('\n') || null,
  'show mls qos {queue-set|aggregate-policer} [WORD]': cNone, 'show auto qos interface': cNone, 'show voice vlan': cNone, 'show monitor detail': d => cOut(d, 'show monitor'), 'show ip igmp snooping querier': () => 'Vlan      IP Address               IGMP Version   Port\n-------------------------------------------------------------',
  'show env stack': () => 'System Temperature Value: 35 Degree Celsius\nSystem Temperature State: GREEN', 'show switch {stack-ports|neighbors}': (d, w) => w[2] == 'neighbors' ? '  Switch #    Port 1       Port 2\n  --------    ------       ------\n      1        None         None' : '  Switch #    Port 1       Port 2\n  --------    ------       ------\n    1          Down         Down',
  'show platform port-asic LINE': cNone, 'show macsec {summary|interface IF}': cNone, 'show link state group [detail]': () => 'Link State Group: 1      Status: Disabled, Down\nLink State Group: 2      Status: Disabled, Down', 'show flowcontrol [interface IF]': d => 'Port       Send FlowControl  Receive FlowControl  RxPause TxPause\n           admin    oper     admin    oper\n---------  -------- -------- -------- --------    ------- -------\n' + cPorts(d).map(p => pname(d, p).replace(/^f/, 'Fa').padEnd(11) + 'Unsupp.  Unsupp.  off      off         0       0').join('\n')
}, 'e');
cShows('R', dhcpShow);
cShows('3', dhcpShow);
