/* ===== CCNA configuration commands (table format: 67-ccna-grammar.js) =====
   What has a real effect in the lab is done by the CX functions below (ACL, NAT ports, DHCP pools, HSRP/VRRP/GLBP, track, secondary
   addresses, IPv6 ACL, users, line vty...). The rest (AAA servers, QoS, VPN, BGP, MST...) is kept, shown in the config and in "show". */
Object.assign(CMODE, { radius: 'config-radius-server', tacacs: 'config-server-tacacs', aaag: 'config-sg-radius', archive: 'config-archive', archlog: 'config-archive-log-cfg',
  view: 'config-view', eem: 'config-applet', keych: 'config-keychain', key: 'config-keychain-key', cmap: 'config-cmap', pmap: 'config-pmap', pmapc: 'config-pmap-c', trange: 'config-time-range',
  vrf: 'config-vrf', vrfaf: 'config-vrf-af', track: 'config-track', sla: 'config-ip-sla', slae: 'config-ip-sla-echo', rmap: 'config-route-map', flowe: 'config-flow-exporter', flowr: 'config-flow-record', flowm: 'config-flow-monitor',
  isakmp: 'config-isakmp', tset: 'cfg-crypto-trans', cmapx: 'config-crypto-map', bgp: 'config-router', eign: 'config-router', eigaf: 'config-router-af', rip6: 'config-rtr', eig6: 'config-rtr', dhcp6: 'config-dhcpv6',
  acl6: 'config-ipv6-acl', vif: 'config-if', vport: 'config-voiceport', dpeer: 'config-dial-peer', tsvc: 'config-telephony', zone: 'config-sec-zone', zpair: 'config-sec-zone-pair', mst: 'config-mst', arpacl: 'config-arp-nacl', macacl: 'config-ext-macl', vmap: 'config-access-map' });
const LV = '{emergencies|alerts|critical|errors|warnings|notifications|informational|debugging|<0-7>}', LVN = ['emergencies', 'alerts', 'critical', 'errors', 'warnings', 'notifications', 'informational', 'debugging'];
cTable(`
@c A
.crypto key generate rsa [general-keys] [modulus <360-4096>]
crypto key zeroize rsa => rsaZero
banner {login|exec|incoming}! LINE => banner
enable password! [{0|7}] WORD => enPw
enable password level <1-15> WORD
enable secret {5|8|9} WORD => enHash
enable algorithm-type {md5|sha256|scrypt} secret WORD => enAlg
enable secret! => enNo
service timestamps {log|debug}! {datetime [msec] [localtime] [show-timezone] [year]|uptime}
service {sequence-numbers|tcp-keepalives-in|tcp-keepalives-out|tcp-small-servers|udp-small-servers|internal|finger|compress-config}
~service {pad|config|dhcp|call-home} => svc
hostname! => noHost
username WORD! {secret|password} [{0|5|7|8|9}] WORD => user
username WORD! privilege <0-15> [{secret|password} [{0|5|7|8|9}] WORD] => user
username WORD! algorithm-type {md5|sha256|scrypt} secret WORD => user
username WORD! privilege <0-15> algorithm-type {md5|sha256|scrypt} secret WORD => user
username WORD! nopassword => user
username WORD! => user
ip domain name WORD => domName
ip {domain-name|domain name}! => domName
~ip domain-lookup
~ip domain lookup => domLk
ip domain list WORD
ip name-server! A.B.C.D [A.B.C.D] [A.B.C.D] => dnsSrv
ip ssh version! => sshNo
ip ssh source-interface! IF
ip ssh {time-out|authentication-retries}! => sshNo
login delay! <1-10>
login quiet-mode access-class! WORD
login {on-failure|on-success}! [{log|trap}] [every <1-65535>]
security authentication failure rate! <2-1024> [log]
security passwords min-length! => pwMin
line vty <0-15> [<0-15>] => vty
line aux 0 => aux
clock summer-time! WORD {recurring|date} [LINE]
clock timezone! => tzNo
ntp server A.B.C.D! [LINE] => ntpSrv
ntp peer A.B.C.D! [LINE]
ntp master! [<1-15>] => ntpM
ntp source! IF
ntp {authenticate|update-calendar|logging}
ntp authentication-key <1-4294967295>! md5 WORD [<0-7>]
ntp trusted-key <1-4294967295>
ntp access-group {peer|serve|serve-only|query-only}! WORD
logging A.B.C.D => logHost
logging host A.B.C.D! [LINE] => logHost
logging {trap|history}! [${LV}] => lvl
logging buffered! [${LV}] => lvl
logging buffered! <4096-2147483647> [${LV}] => lvl
~logging {console|monitor}! [${LV}] => lvl
logging facility! WORD
logging source-interface! IF
~logging on
logging {userinfo|count}
logging rate-limit! <1-10000>
logging origin-id! {hostname|ip|string WORD}
snmp-server community WORD! [{ro|rw}] [WORD] => comm
snmp-server {location|contact|chassis-id|engineID}! LINE
snmp-server enable traps [LINE]
snmp-server host A.B.C.D! LINE
snmp-server view WORD WORD! {included|excluded}
snmp-server group WORD! {v1|v2c|v3} [{noauth|auth|priv}] [LINE]
^snmp-server user WORD! WORD [LINE] => snmpU
snmp-server trap-source! IF
snmp-server source-interface {traps|informs}! IF
snmp-server ifindex persist
cdp timer! <5-254>
cdp holdtime! <10-255>
~cdp advertise-v2
lldp timer! <5-65534>
lldp holdtime! <0-65535>
lldp reinit! <2-5>
~lldp tlv-select WORD
aaa new-model
aaa authentication {login|enable|ppp|dot1x} {default|WORD}! LINE
aaa authentication {banner|fail-message|username-prompt|password-prompt}! LINE
aaa authorization {exec|network|config-commands|console|auth-proxy} {default|WORD}! LINE
aaa authorization {console|config-commands}
aaa authorization commands <0-15> {default|WORD}! LINE
aaa accounting {exec|network|connection|system|dot1x} {default|WORD}! LINE
aaa accounting commands <0-15> {default|WORD}! LINE
aaa accounting update! LINE
aaa group server {radius|tacacs+} WORD > aaag
aaa local authentication attempts max-fail! <1-65535>
aaa session-id common
aaa server radius dynamic-author
radius server WORD > radius
tacacs server WORD > tacacs
radius-server host A.B.C.D! [LINE]
tacacs-server host A.B.C.D! [LINE]
{radius-server|tacacs-server} key! LINE
{radius-server|tacacs-server} {timeout|retransmit|deadtime}! <0-1440>
radius-server attribute LINE
ip {radius|tacacs} source-interface! IF
&ip http {server|secure-server}
ip http authentication! {local|enable|aaa}
ip http {access-class|port|secure-port|max-connections|timeout-policy}! LINE
ip {ftp|tftp|telnet} source-interface! IF
ip ftp {username|password}! WORD
ip scp server enable
ip tcp synwait-time! <5-300>
boot system! => bootNo
boot system LINE => bootSys
^config-register! WORD => confReg
alias {exec|configure|interface} WORD! LINE
alias {exec|configure|interface} WORD! => aliasNo
privilege {exec|configure|interface|line} {level|all level} <0-15> LINE
parser view WORD [superview] > view
default interface IF => defIf
event manager applet WORD > eem
archive > archive
ip options! {drop|ignore}
~ip {source-route|classless|subnet-zero|gratuitous-arps}
~ip bootp server
ip finger
arp A.B.C.D MAC arpa
key chain WORD > keych
class-map [{match-any|match-all}] WORD > cmap
policy-map WORD > pmap
time-range WORD > trange
access-list <1-2699> LINE => acl
access-list <1-2699>! => acl
ip access-list {standard|extended} WORD => aclN
ip access-list resequence WORD <1-2147483647> <1-2147483647> => aclRe
ip access-list log-update threshold! <0-2147483647>
interface range LINE => range
interface port-channel <1-255> => po
interface IF => noIf

@c R
ip default-gateway! A.B.C.D
ip dhcp ping {packets|timeout}! <0-10000>
~ip dhcp conflict logging
ip dhcp database! LINE
ip dhcp relay information trust-all
ip default-network A.B.C.D
~ip cef
~ip routing => ipRt
ipv6 {cef|multicast-routing|source-route}
ipv6 dhcp pool WORD > dhcp6
ipv6 router rip WORD > rip6
ipv6 router eigrp <1-65535> > eig6
ip nat inside source static {tcp|udp} A.B.C.D <1-65535> A.B.C.D <1-65535> [extendable] => pf
ip nat inside source static {tcp|udp} A.B.C.D <1-65535> interface IF <1-65535> => pf
ip nat inside source static network A.B.C.D A.B.C.D LINE
ip nat inside source route-map WORD {interface|pool} WORD [overload]
ip nat outside source static A.B.C.D A.B.C.D
ip nat pool WORD A.B.C.D A.B.C.D prefix-length <1-30> => natPool
ip nat pool WORD! => natPool
ip nat inside source list WORD interface IF [overload] => natList
ip nat inside source list WORD pool WORD [overload] => natList
ip nat translation {timeout|tcp-timeout|udp-timeout|icmp-timeout|max-entries}! <0-2147483647>
router bgp <1-65535> > bgp
router eigrp WORD => eigN
interface {tunnel|dialer|null|bvi|virtual-template} <0-2147483647> > vif
ip sla <1-2147483647> > sla
ip sla schedule <1-2147483647>! LINE
ip sla responder
ip vrf WORD > vrf
vrf definition WORD > vrf
ip prefix-list WORD seq <1-4294967294> {permit|deny} WORD [LINE]
ip prefix-list WORD {permit|deny} WORD [LINE] => plist
ip prefix-list WORD description LINE
ip prefix-list WORD!
route-map WORD [{permit|deny}] [<0-65535>] => rmap
ip as-path access-list <1-500> {permit|deny} LINE
ip flow-export {destination|version|source}! LINE
ip flow-cache timeout {active|inactive}! <1-600>
flow exporter WORD > flowe
flow record WORD > flowr
flow monitor WORD > flowm
crypto isakmp policy <1-10000> > isakmp
crypto isakmp key WORD address A.B.C.D [A.B.C.D]
~crypto isakmp enable
crypto ipsec transform-set WORD! LINE > tset
crypto ipsec security-association lifetime {seconds|kilobytes}! <120-4294967295>
crypto map WORD <1-65535> ipsec-isakmp > cmapx
license boot {module|level} LINE => lic
license accept end user agreement
ip multicast-routing [distributed]
ip pim rp-address A.B.C.D
ip forward-protocol udp [WORD]
~ip forward-protocol nd
voice-port WORD > vport
dial-peer voice <1-2147483647> {pots|voip} > dpeer
telephony-service > tsvc
zone security WORD > zone
zone-pair security WORD source WORD destination WORD > zpair
class-map type inspect [{match-any|match-all}] WORD > cmap
policy-map type inspect WORD > pmap
ip inspect name WORD LINE
ip local pool WORD A.B.C.D [A.B.C.D]
ip local policy route-map! WORD

@c L
track <1-1000> interface IF {line-protocol|ip routing} > track
track <1-1000> ip sla <1-2147483647> [{reachability|state}] > track
track <1-1000> ip route A.B.C.D A.B.C.D reachability > track
track <1-1000> list {boolean {and|or}|threshold weight} > track
ipv6 access-list WORD => acl6

@c S
ip dhcp pool WORD => pool
ip dhcp excluded-address A.B.C.D [A.B.C.D] => excl
ip dhcp conflict logging
vlan VLANS => vlans
interface vlan <1-4094> => sviNo
~spanning-tree {vlan VLANS|extend system-id} => stpV
spanning-tree vlan VLANS {hello-time|forward-time|max-age}! <1-200>
spanning-tree portfast {bpdufilter|edge|edge bpduguard|edge bpdufilter|network|normal} default => stpEdge
spanning-tree loopguard default
spanning-tree pathcost method! {long|short}
spanning-tree {uplinkfast|backbonefast|etherchannel guard misconfig}
spanning-tree transmit hold-count! <1-20>
spanning-tree mst configuration > mst
spanning-tree mst WORD! priority <0-61440> => mstP
spanning-tree mst WORD! root {primary|secondary} => mstP
spanning-tree mst {hello-time|forward-time|max-age|max-hops}! <1-255>
^vtp pruning => vtpP
~errdisable detect cause WORD
~ip dhcp snooping {information option|verify mac-address}
ip dhcp snooping information option allow-untrusted
ip dhcp snooping database! LINE
ip arp inspection validate! {src-mac|dst-mac|ip} [{src-mac|dst-mac|ip}] [{src-mac|dst-mac|ip}]
ip arp inspection filter WORD vlan VLANS [static]
ip arp inspection log-buffer entries! <0-1024>
arp access-list WORD > arpacl
ip source binding MAC vlan <1-4094> A.B.C.D interface IF
mac address-table aging-time! <0-1000000> [vlan <1-4094>]
mac address-table {learning vlan VLANS|notification change}
mac access-list extended WORD > macacl
port-channel load-balance! {src-mac|dst-mac|src-dst-mac|src-ip|dst-ip|src-dst-ip|src-port|dst-port|src-dst-port}
lacp system-priority! <0-65535>
udld aggressive
udld message time! <1-90>
mls qos
mls qos srr-queue {input|output} LINE
mls qos map LINE
auto qos srnd4
monitor session <1-66> source {interface IF|vlan VLANS|remote vlan <2-4094>}! [{both|rx|tx}] => span
monitor session <1-66> destination {interface IF|remote vlan <2-4094>}! [encapsulation LINE] => span
monitor session <1-66>! => spanNo
dot1x system-auth-control
^sdm prefer! LINE => sdm
^system mtu! [{jumbo|routing}] <1500-9198> => sysMtu
ip default-gateway! => gwNo
~ip igmp snooping [vlan <1-4094>]
vlan access-map WORD [<0-65535>] > vmap
vlan filter WORD vlan-list VLANS
vlan internal allocation policy! {ascending|descending}
vlan dot1q tag native
power inline consumption default! <2000-30000>
device-tracking tracking
ip device tracking
@c 3
ip cef => ipRt
license right-to-use activate WORD => lic
license boot level LINE => lic
^switch <1-9> {priority|renumber}! <1-15> => stack
router eigrp WORD => eigN
router bgp <1-65535> > bgp
ip vrf WORD > vrf
vrf definition WORD > vrf
ip sla <1-2147483647> > sla
ip sla schedule <1-2147483647>! LINE
ip prefix-list WORD seq <1-4294967294> {permit|deny} WORD [LINE]
route-map WORD [{permit|deny}] [<0-65535>] => rmap
interface tunnel <0-2147483647> > vif
ip multicast-routing [distributed]
ipv6 router eigrp <1-65535> > eig6
ipv6 dhcp pool WORD > dhcp6

@i A
load-interval! <30-600>
delay! <1-16777215>
~keepalive! [<0-32767>]
logging event LINE
~mdix auto
service-policy {input|output}! WORD
~snmp trap link-status
~lldp {transmit|receive}
~cdp enable => cdpIf
ip access-group WORD {in|out} => accGrp
description! LINE => desc
shutdown => shut
priority-queue out
max-reserved-bandwidth! <1-100>
carrier-delay! <0-60>
macro description! LINE

@i L
ip address A.B.C.D A.B.C.D secondary => sec
ip address dhcp => ipDhcp
ip address! => ipNo
ip helper-address A.B.C.D => helper
~ip {proxy-arp|redirects|unreachables|route-cache|mroute-cache}
ip {directed-broadcast|mask-reply|local-proxy-arp}
ip tcp adjust-mss! <500-1460>
ip mtu! <68-9198> => ipMtu
ip pim {sparse-mode|dense-mode|sparse-dense-mode}
ip igmp version! <1-3>
ip policy route-map! WORD
ip verify unicast source reachable-via! {rx|any}
{ip vrf|vrf} forwarding! WORD
ip hello-interval eigrp <1-65535>! <1-65535>
ip hold-time eigrp <1-65535>! <1-65535>
ip bandwidth-percent eigrp <1-65535>! <1-999999>
~ip split-horizon
~ip split-horizon eigrp <1-65535>
ip summary-address eigrp <1-65535> A.B.C.D A.B.C.D
ip summary-address rip A.B.C.D A.B.C.D
ip rip {send|receive} version! {1|2} [{1|2}]
ip rip version! <1-2> => ripV
ip rip authentication mode! {md5|text}
ip rip authentication key-chain! WORD
ip authentication mode eigrp <1-65535>! md5
ip authentication key-chain eigrp <1-65535>! WORD
standby [<0-4095>] ip [A.B.C.D] [secondary] => fhrp
standby [<0-4095>] priority! <0-255> => fhrp
standby [<0-4095>] preempt! [delay minimum <0-3600>] => fhrp
standby [<0-4095>] track <1-1000>! [decrement <1-255>] => fhrp
standby [<0-4095>] track <1-1000>! shutdown => fhrp
standby [<0-4095>] track IF! [<1-255>] => fhrp
standby [<0-4095>] timers! [msec] <1-65535> [msec] <1-65535> => fhrp
standby [<0-4095>] authentication! {md5 key-string|md5 key-chain|text} WORD => fhrp
standby [<0-4095>] authentication! WORD => fhrp
standby [<0-4095>] name! WORD => fhrp
standby [<0-4095>] mac-address! MAC => fhrp
standby [<0-4095>] ipv6! {autoconfig|X:X::X|X:X::X/P} => fhrp
standby version! <1-2>
standby delay minimum! <0-10000> reload <0-10000>
standby <0-4095>! => fhrp
{vrrp|glbp} <1-255> ip A.B.C.D => fhrp
{vrrp|glbp} <1-255> priority! <1-254> => fhrp
{vrrp|glbp} <1-255> preempt! [delay minimum <0-3600>] => fhrp
{vrrp|glbp} <1-255> timers! LINE => fhrp
{vrrp|glbp} <1-255> authentication! LINE => fhrp
vrrp <1-255> track <1-1000>! [decrement <1-255>] => fhrp
vrrp <1-255> description! LINE => fhrp
glbp <1-255> {load-balancing|name|weighting}! LINE => fhrp
{vrrp|glbp} <1-255>! => fhrp
arp timeout! <0-2147483>
.ipv6 address X:X::X/P => v6on
.ipv6 address X:X::X/P eui-64 => v6on
.ipv6 address X:X::X link-local => v6x
.ipv6 address autoconfig => v6x
.ipv6 enable => v6x
ipv6 address dhcp [rapid-commit]
.ipv6 ospf <1-65535> area WORD => v6ospf
ipv6 ospf {cost|priority|hello-interval|dead-interval|network}! WORD
ipv6 traffic-filter WORD {in|out} => v6filt
ipv6 nd {other-config-flag|managed-config-flag}
ipv6 nd prefix X:X::X/P [LINE]
ipv6 nd ra {suppress [all]|interval <4-1800>|lifetime <0-9000>}
ipv6 nd router-preference! {high|medium|low}
ipv6 nd raguard
ipv6 dhcp server! WORD [rapid-commit]
ipv6 dhcp relay destination X:X::X [IF]
ipv6 rip WORD enable
ipv6 rip WORD default-information {originate|only}
ipv6 eigrp <1-65535>
ipv6 mtu! <1280-1500>
~ipv6 {redirects|unreachables}
@i R
ip flow {ingress|egress}
ip flow monitor WORD {input|output}
ip nbar protocol-discovery
ip virtual-reassembly [in]
ip inspect WORD {in|out}
crypto map! WORD
zone-member security! WORD
media-type! {rj45|sfp}
~negotiation auto
~mop enabled
pppoe enable [group WORD]
pppoe-client dial-pool-number! <1-255>
mac-address! MAC
hold-queue <0-240000> {in|out}
traffic-shape rate LINE
fair-queue
encapsulation {dot1q <1-4094>|dot1q}! => noEnc
.ip nat {inside|outside} => natIf

@i S
switchport mode! => swNo
~switchport nonegotiate => nonego
ip address dhcp => ipDhcp
switchport voice vlan! {dot1p|none|untagged}
.switchport port-security mac-address sticky
.spanning-tree portfast [trunk]
switchport trunk pruning vlan! VLANS
switchport trunk encapsulation! {dot1q|negotiate|isl} => encap
switchport host => swHost
switchport {protected|block unicast|block multicast}
switchport private-vlan LINE
switchport port-security maximum! <1-8192> [vlan {access|voice|VLANS}] => psMax
switchport port-security mac-address MAC [vlan {access|voice|<1-4094>}] => psMac
switchport port-security mac-address sticky MAC => psMac
switchport port-security aging {time! <0-1440>|type! {absolute|inactivity}|static}
switchport port-security! => psNo
switchport port-security violation! => psNo
switchport backup interface! IF
spanning-tree portfast {disable|edge|edge trunk|network} => stpPf
spanning-tree bpdufilter! {enable|disable}
spanning-tree guard! {root|loop|none}
spanning-tree link-type! {point-to-point|shared}
spanning-tree vlan VLANS {cost! <1-200000000>|port-priority! <0-240>}
spanning-tree mst WORD {cost! <1-200000000>|port-priority! <0-240>}
channel-group! => chNo
channel-group <1-48> => chNo
channel-protocol! {lacp|pagp}
lacp port-priority! <0-65535>
lacp rate! {fast|normal}
pagp port-priority! <0-255>
ip arp inspection limit! {rate <0-2048> [burst interval <1-15>]|none}
ip dhcp snooping limit rate! => snRate
ip dhcp snooping vlan LINE
ip verify source [port-security]
ip arp inspection filter WORD
storm-control {broadcast|multicast|unicast} level! WORD WORD
storm-control {broadcast|multicast|unicast} level! {bps|pps} WORD [WORD]
storm-control {broadcast|multicast|unicast} level! => stormNo
storm-control action! => stormNo
power inline! {auto|never|static|consumption <4000-30000>|port priority LINE} [max <4000-30000>]
udld port! [aggressive] => udld
dot1x {pae authenticator|port-control {auto|force-authorized|force-unauthorized}|timeout LINE|reauthentication}
{authentication|access-session} {port-control! {auto|force-authorized|force-unauthorized}|host-mode! LINE|order! LINE|priority! LINE|periodic|open|violation! LINE|event LINE}
mab
mls qos trust! [{cos|dscp|ip-precedence|device cisco-phone}]
mls qos cos! {<0-7>|override}
auto qos {voip {cisco-phone|cisco-softphone|trust}|trust}
srr-queue bandwidth {share|shape}! LINE
speed! nonegotiate
negotiation auto
ip access-group WORD in => accGrp
mac access-group WORD in
bandwidth! <1-10000000> => bwSw
mtu! <1500-9198>
@i 3
ip nat {inside|outside}

@v S
name! WORD => vname
state! {active|suspend} => vstate
shutdown => vshut
^remote-span
^mtu! <576-18190>
private-vlan LINE

@l A
password! [{0|7}] WORD => lpw
login authentication! {default|WORD}
login! => lNo
exec-timeout! <0-35791> [<0-2147483>] => execT
logging synchronous [level WORD]
transport input! {ssh telnet|telnet ssh} => trIn
.transport input! {all|none|ssh|telnet} => trOne
transport output! {all|none|ssh|telnet|ssh telnet|telnet ssh}
transport preferred! {none|ssh|telnet}
access-class WORD {in|out} [vrf-also] => accCls
ipv6 access-class WORD {in|out}
privilege level! => lNo
^history size! <0-256>
session-limit! <0-4294967295>
session-timeout! <0-35791> [output]
absolute-timeout! <0-10000>
^length! <0-512>
^width! <0-512>
speed! <0-4294967295>
stopbits! {1|1.5|2}
databits! {5|6|7|8}
parity! {none|even|odd|mark|space}
flowcontrol! {none|software|hardware}
~{exec|motd-banner|exec-banner}
autocommand! LINE
{lockable|monitor|vacant-message}
rotary! <0-127>
{authorization|accounting} {exec|commands <0-15>|connection}! {default|WORD}
escape-character! WORD

@d A
network! => dNet
default-router! A.B.C.D [A.B.C.D] [A.B.C.D] => dGw
dns-server! A.B.C.D [A.B.C.D] [A.B.C.D] => dDns
network A.B.C.D [WORD] => dNet
domain-name! WORD
lease! {infinite|<0-365> [<0-23>] [<0-59>]}
option <0-254>! {ip|ascii|hex} LINE
{next-server|netbios-name-server}! A.B.C.D [A.B.C.D]
bootfile! WORD
netbios-node-type! {b-node|h-node|m-node|p-node}
host! A.B.C.D [WORD] => dHost
{hardware-address|client-identifier}! WORD [WORD]
client-name! WORD
import all
vrf! WORD
class WORD

@a A
<1-2147483647>! {permit|deny|remark} LINE => ace
{permit|deny|remark}! LINE => ace
<1-2147483647>! => ace
evaluate WORD => ace

@x:radius A
address ipv4! WORD [auth-port <0-65535>] [acct-port <0-65535>]
key! [{0|6|7}] LINE
timeout! <1-1000>
retransmit! <0-100>
automate-tester LINE
@x:tacacs A
address ipv4! WORD
key! [{0|6|7}] LINE
single-connection
timeout! <1-1000>
port! <0-65535>
@x:aaag A
server name WORD
server A.B.C.D [LINE]
server-private A.B.C.D [LINE]
ip {radius|tacacs} source-interface! IF
@x:archive A
path! LINE
write-memory
time-period! <1-525600>
maximum! <1-14>
log config > archlog
@x:archlog A
logging {enable|size <1-1000>}
hidekeys
notify syslog
@x:view A
secret! [{0|5}] WORD
commands LINE
view WORD
@x:eem A
event LINE
action WORD! LINE
description! LINE
@x:keych A
key <0-2147483647> > key
@x:key A
key-string! [{0|7}] LINE
cryptographic-algorithm! {md5|hmac-sha-1|hmac-sha-256|hmac-sha-384|hmac-sha-512}
{accept-lifetime|send-lifetime}! LINE
@x:trange A
periodic LINE
absolute LINE
@x:cmap A
match [not] protocol LINE
match [not] access-group {<1-2699>|name WORD}
match [not] {ip dscp|dscp|ip precedence|precedence|cos|vlan} LINE
match any
match [not] {input-interface IF|class-map WORD|packet length LINE}
description! LINE
@x:pmap A
class {class-default|WORD} > pmapc
class type inspect WORD > pmapc
description! LINE
@x:pmapc A
priority! [{level <1-2>|percent <1-100>|<8-10000000>}] [<32-2000000>]
bandwidth! {percent <1-100>|remaining percent <1-100>|<8-10000000>}
fair-queue! [<1-4096>]
random-detect! [{dscp-based|precedence-based}]
random-detect dscp WORD! LINE
police! LINE
shape {average|peak}! LINE
set {ip dscp|dscp|ip precedence|precedence|cos|mpls experimental topmost}! WORD
queue-limit! <1-8192> [packets]
{drop|inspect|pass|trust cos|trust dscp}
service-policy! WORD
@x:track L
delay {up <0-180>|down <0-180>|up <0-180> down <0-180>}
object <1-1000> [not]
@x:sla L
icmp-echo A.B.C.D [{source-interface IF|source-ip A.B.C.D}] > slae
udp-jitter A.B.C.D <1-65535> [LINE] > slae
tcp-connect A.B.C.D <1-65535> [LINE] > slae
http get WORD > slae
@x:slae L
frequency! <1-604800>
timeout! <0-604800000>
threshold! <0-60000>
tag! LINE
owner! LINE
tos! <0-255>
request-data-size! <0-16384>
@x:rmap L
match ip address [prefix-list] WORD [WORD]
match {interface IF|metric LINE|tag LINE|ip next-hop WORD}
set {ip next-hop|local-preference|metric|metric-type|tag|weight|as-path prepend|community|origin|interface|ip default next-hop}! LINE
continue! [<1-65535>]
description! LINE
@x:vrf L
rd! WORD
route-target {import|export|both} WORD
description! LINE
address-family {ipv4|ipv6} > vrfaf
@x:vrfaf L
route-target {import|export|both} WORD
exit-address-family => afExit
@x:bgp L
bgp router-id! A.B.C.D
bgp {log-neighbor-changes|bestpath LINE|default LINE}
~synchronization
neighbor WORD {remote-as! <1-4294967295>|update-source! IF|next-hop-self|description! LINE|shutdown|password! LINE|route-map WORD {in|out}|prefix-list WORD {in|out}|ebgp-multihop! [<1-255>]|soft-reconfiguration inbound|peer-group WORD|timers! LINE|default-originate|send-community|weight! <0-65535>|activate}
network A.B.C.D [mask A.B.C.D]
aggregate-address A.B.C.D A.B.C.D [summary-only]
redistribute {connected|static|rip|ospf <1-65535>|eigrp <1-65535>} [LINE]
~auto-summary
maximum-paths! <1-32>
distance bgp! LINE
timers bgp! LINE
@x:rip6 R
redistribute LINE
distance! <1-254>
maximum-paths! <1-16>
@x:eig6 L
eigrp router-id! A.B.C.D
~shutdown => eig6sh
passive-interface {default|IF}
redistribute LINE
maximum-paths! <1-16>
variance! <1-128>
@x:eign L
address-family {ipv4|ipv6} unicast autonomous-system <1-65535> > eigaf
address-family {ipv4|ipv6} autonomous-system <1-65535> > eigaf
~shutdown
@x:eigaf L
network A.B.C.D [A.B.C.D]
eigrp {router-id! A.B.C.D|stub [LINE]}
af-interface WORD
topology base
exit-address-family => afExit
@x:dhcp6 L
address prefix X:X::X/P [lifetime LINE]
{dns-server|sip-server} X:X::X
domain-name! WORD
prefix-delegation LINE
@x:acl6 L
{permit|deny|remark}! LINE => ace6
sequence <1-4294967295>! {permit|deny|remark} LINE => ace6
sequence <1-4294967295>! => ace6
@x:flowe R
{destination|source|transport|export-protocol|template|ttl}! LINE
@x:flowr R
{match|collect} LINE
@x:flowm R
{exporter|record}! LINE
cache LINE
@x:isakmp R
{encryption|encr|hash|authentication|group|lifetime}! LINE
@x:tset R
mode! {tunnel|transport}
@x:cmapx R
match address! WORD
set {peer|transform-set|pfs|security-association}! LINE
@x:vif L
ip address A.B.C.D A.B.C.D
ip address {negotiated|dhcp}
ip unnumbered! IF
description! LINE
shutdown
tunnel {source! {A.B.C.D|IF}|destination! A.B.C.D|mode! {gre ip|gre multipoint|ipsec ipv4|ipv6ip}|key! <0-4294967295>|protection ipsec profile! WORD}
keepalive! [<0-32767>] [<1-255>]
ip mtu! <68-10000>
ip tcp adjust-mss! <500-1460>
bandwidth! <1-10000000>
ip ospf <1-65535> area WORD
ip ospf {cost|network|hello-interval|dead-interval|priority}! LINE
ip nat {inside|outside}
ip access-group WORD {in|out}
ipv6 {enable|address LINE}
encapsulation! LINE
ppp LINE
dialer {pool <1-255>|persistent}
ip {unreachables|redirects|proxy-arp}
@x:vport R
description! LINE
{shutdown|signal LINE|station-id LINE}
@x:dpeer R
destination-pattern! WORD
port! WORD
session target! WORD
codec! WORD
@x:tsvc R
{max-ephones|max-dn}! <1-500>
ip source-address! A.B.C.D [port <1-65535>]
auto assign LINE
create cnf-files
@x:zone R
description! LINE
@x:zpair R
service-policy type inspect! WORD
@x:mst S
name! WORD
revision! <0-65535>
instance <0-4094>! vlan VLANS
show {pending|current} => mstShow
@x:arpacl S
{permit|deny} ip {any|host A.B.C.D} mac {any|host MAC} [log]
@x:macacl S
{permit|deny} LINE
@x:vmap S
match {ip|ipv6|mac} address WORD
action {forward|drop} [log]

@r:rip L
version! => ripVer
timers basic! <0-4294967295> <1-4294967295> <0-4294967295> <1-4294967295>
maximum-paths! <1-32>
neighbor A.B.C.D
default-metric! <1-16>
offset-list WORD {in|out}! <0-16> [IF]
distribute-list {prefix WORD|WORD} {in|out} [IF]
~validate-update-source
redistribute {ospf <1-65535>|eigrp <1-65535>|static|connected|bgp <1-65535>} [LINE] => redist
@r:eigrp L
eigrp router-id! => eigRid
maximum-paths! <1-32>
metric weights! LINE
default-metric! <1-4294967295> <0-4294967295> <0-255> <1-255> <1-65535>
eigrp stub! [LINE]
~eigrp {log-neighbor-changes|log-neighbor-warnings}
~shutdown
neighbor A.B.C.D IF
timers active-time! [{<1-65535>|disabled}]
distribute-list {prefix WORD|route-map WORD|WORD} {in|out} [IF]
offset-list WORD {in|out}! <0-2147483647> [IF]
auto-summary => eigAuto
summary-metric LINE
redistribute {ospf <1-65535>|static|connected|rip|bgp <1-65535>} [LINE] => redist
@r:ospf3 L
passive-interface {default|IF}
default-information originate! [always] [metric <0-16777214>]
auto-cost reference-bandwidth! <1-4294967>
area WORD {stub [no-summary]|nssa [LINE]|range X:X::X/P [LINE]|virtual-link A.B.C.D}
redistribute {static|connected|rip WORD|eigrp <1-65535>|bgp <1-65535>} [LINE]
maximum-paths! <1-32>
distance! <1-254>
~log-adjacency-changes [detail]
timers LINE
`);
/* IOS shows these with the default value when written explicitly */
['~log-adjacency-changes'];
for (let i = NOOP.length - 1; i >= 0; i--) {
  const p = NOOP[i], b = p[0] == 'no' ? p.slice(1) : p, lit = b.filter(x => x != '*');
  if (/^(terminal|disable|description|duplex|speed|clock rate|exit)/.test(b.join(' '))) continue;
  if (CSPEC.some(s => lit.every((x, k) => (s.tk[k] || '').toLowerCase() == x))) NOOP.splice(i, 1)
}

/* ---------- functions (CX): X = {d, m, w: words, no, say, line, ok(), bad(i), go(command): the older layers} ---------- */
const wAfter = (w, x) => { const i = w.indexOf(x); return i < 0 ? null : w[i + 1] };
CX.rsaZero = ({ d, say, no }) => { if (!d.rsa) return say('% No Signature Keys found in configuration.'), true; snap(); delete d.rsa; say('% All RSA keys will be removed.\n% All router certs issued using these keys will also be removed.\nDo you really want to remove these keys? [yes/no]: yes'); save(); return true };
CX.banner = X => {
  if (X.no) return;
  const s = X.w.slice(2).join(' '), dl = s[0] == '^' ? s.slice(0, 2) : s[0], e = s.indexOf(dl, dl.length);
  if (e < 0) return X.say('% Banner must end with the delimiter ' + dl), true;
  X.line = 'banner ' + X.w[1] + ' ^C' + s.slice(dl.length, e) + '^C'
};
CX.enPw = ({ d, w, no, ok, say }) => { if (!no && d.pwMin && w.at(-1).length < d.pwMin) return; snap(); if (no) delete d.enpw; else d.enpw = w.at(-1); if (!no && d.secret == w.at(-1)) say('The enable password you have chosen is the same as your enable secret.\nThis is not recommended.  Re-enter the enable password.'); return ok() };
CX.enHash = X => { snap(); delete X.d.secret; delete X.d.secalg };
CX.enAlg = ({ d, w, no, ok }) => { snap(); if (no) delete d.secret; else { d.secret = w[4]; d.secalg = { md5: null, sha256: 8, scrypt: 9 }[w[2]] || undefined } return ok() };
CX.enNo = X => { if (!X.no) return 'enable secret'; snap(); delete X.d.secret; delete X.d.secalg; xcDel(X.d, '', 'enable secret'); return X.ok() };
CX.svc = X => { if (X.w[1] == 'dhcp') X.d.nodhcp = X.no || undefined };
CX.noHost = X => { snap(); X.d.name = X.d.t == 'sw' ? 'Switch' : 'Router'; return X.ok() };
/* users: d.user = the last one, d.ux = the others */
const uGet = (t, n) => n == null ? null : t.user?.name == n ? t.user : t.ux?.[n] ? { name: n, ...t.ux[n] } : null;
CX.user = ({ d, w, no, say, ok, bad }) => {
  const n = w[1];
  if (no) { snap(); if (d.user?.name == n) delete d.user; if (d.ux) delete d.ux[n]; return ok() }
  if (w.length < 3) return say('% Incomplete command.'), true;
  const pr = wAfter(w, 'privilege'), pi = w.findIndex((x, i) => i > 1 && /^(secret|password)$/.test(x)), pw = pi < 0 ? null : w.at(-1);
  if (pw && d.pwMin && pw.length < d.pwMin && !/^[57-9]$/.test(w[pi + 1])) return say('% Password too short - must be at least ' + d.pwMin + ' characters. Password configuration failed'), true;
  snap();
  const old = uGet(d, n);
  if (d.user && d.user.name != n) { d.ux = d.ux || {}; d.ux[d.user.name] = { pass: d.user.pass, priv: d.user.priv }; }
  if (d.ux) { delete d.ux[n]; if (!Object.keys(d.ux).length) delete d.ux }
  d.user = { name: n, pass: pw ?? old?.pass ?? '', ...(pr != null || old?.priv != null ? { priv: pr != null ? +pr : old.priv } : {}) };
  return ok()
};
CX.domName = X => { if (X.no) { snap(); delete X.d.domain; return X.ok() } return X.w.length > 3 || X.w[1] == 'domain-name' ? 'ip domain-name ' + X.w.at(-1) : (X.say('% Incomplete command.'), true) };
CX.domLk = X => { X.w.splice(1, 2, 'domain-lookup'); X.line = 'ip domain-lookup'; snap(); xcDel(X.d, '', 'no ip domain-lookup'); if (X.no) xcAdd(X.d, '', 'no ip domain-lookup', 'no ip domain-lookup'); return X.ok() };
CX.dnsSrv = X => { snap(); if (X.no) delete X.d.dns; else X.d.dns = X.w[2] };
CX.sshNo = X => { if (!X.no) return X.say('% Incomplete command.'), true; snap(); delete X.d[{ version: 'sshv', 'time-out': 'sshTo', 'authentication-retries': 'sshTry' }[X.w[2]]]; return X.ok() };
CX.pwMin = X => { if (!X.no) return X.say('% Incomplete command.'), true; snap(); delete X.d.pwMin; return X.ok() };
CX.tzNo = X => { if (!X.no) return X.say('% Incomplete command.'), true; snap(); delete X.d.tz; return X.ok() };
/* line vty: blocks 0-4 and 5-15 like IOS; "line vty 0 15" edits both */
CX.vty = ({ d, m, w, no, say, ok, bad }) => {
  const a = +w[2], b = +(w[3] ?? w[2]);
  if (b < a) return bad(3);
  snap();
  const L = d.lines = d.lines || {}, set = k => L[k] = L[k] || {};
  if (no) { if (a > 4) { delete L['vty 5 15']; xcDrop(d, 'line vty 5 15') } else say('% Can\'t delete last ' + 5 + ' VTY lines'); return ok() }
  ['range', 's', 'svi', 'lo', 'proto', 'x', 'line2'].forEach(k => delete m[k]);
  m.m = 'l';
  if (a <= 4) { m.line = 'vty 0 4'; set(m.line); if (b > 4) { m.line2 = 'vty 5 15'; set(m.line2) } }
  else { m.line = 'vty 5 15'; set(m.line) }
  return ok()
};
CX.aux = ({ d, m, w, no, bad, ok }) => { if (d.t == 'sw') return bad(1); snap(); (d.lines = d.lines || {})['aux 0'] = d.lines['aux 0'] || {}; m.m = 'l'; m.line = 'aux 0'; return ok() };
/* how a vty login works: line settings, and "aaa new-model" (login default local) */
function vtyOf(t) {
  const V = t?.lines?.['vty 0 4'] || t?.lines?.['vty 0 15'] || t?.lines?.['vty 5 15'];
  if (!t || !xcHas(t, '', 'aaa new-model')) return V;
  const nm = xcHas(t, 'line vty 0 4', 'login authentication')?.split(' ')[2] || 'default', l = xcHas(t, '', 'aaa authentication login ' + nm);
  return { ...V, login: !l && nm == 'default' || / local/.test(l || '') ? 'local' : / line/.test(l || '') ? 'line' : 'local' }
}
/* a second NTP / syslog server is kept as well */
CX.ntpSrv = X => {
  const { d, w, no } = X, all = [d.ntp, ...(d.ntps || [])].filter(Boolean).filter(a => a != w[2]);
  snap();
  if (!no) / prefer/.test(X.line) ? all.unshift(w[2]) : all.push(w[2]);
  d.ntp = all[0]; d.ntps = all.slice(1);
  if (!d.ntp) delete d.ntp;
  if (!d.ntps.length) delete d.ntps
};
CX.ntpM = X => { snap(); if (X.no) delete X.d.ntpMaster; else X.d.ntpMaster = true };
CX.logHost = X => {
  const { d, w, no } = X, a = w[1] == 'host' ? w[2] : w[1], all = [d.logHost, ...(d.logHosts || [])].filter(Boolean).filter(x => x != a);
  snap();
  if (!no) all.push(a);
  d.logHost = all[0]; d.logHosts = all.slice(1);
  if (!d.logHost) delete d.logHost;
  if (!d.logHosts.length) delete d.logHosts;
  X.line = 'logging host ' + a + (w[1] == 'host' && w.length > 3 ? ' ' + w.slice(3).join(' ') : ''); X.w = X.line.split(' ');
  xcDel(d, '', 'logging host ' + a);
  if (!no) xcAdd(d, '', X.line, 'logging host ' + a);
  return X.ok()
};
CX.lvl = X => { const w = X.w.slice(); if (/^[0-7]$/.test(w.at(-1)) && w.length > 2) w[w.length - 1] = LVN[+w.at(-1)]; X.line = w.join(' '); if (!X.no && X.w[1] == 'console' && w[2] == 'debugging') X.w.length = 2 };
CX.comm = X => { X.line = X.line.replace(/ (ro|rw)( |$)/, (x, a, b) => ' ' + a.toUpperCase() + b); if (!X.no && X.w.length == 3) X.line += ' RO' };
CX.snmpU = X => { X.line = X.line.replace(/(auth (?:md5|sha) )\S+/, '$1*****').replace(/(priv (?:des|3des|aes(?: \d+)?) )\S+/, '$1*****') };
CX.bootSys = X => {};
CX.bootNo = X => { if (!X.no) return X.say('% Incomplete command.'), true };
CX.confReg = X => { if (!X.no && !/^0x[0-9a-f]{1,4}$/i.test(X.w[1])) return X.bad(1) };
CX.aliasNo = X => { if (!X.no) return X.say('% Incomplete command.'), true };
/* default interface: back to the factory settings */
CX.defIf = ({ d, w, ok, say }) => {
  const k = keyOfNm(d, w.slice(2).join('')), n = 'interface ' + w[2];
  if (typeof k != 'number') return say('% Invalid interface'), true;
  snap();
  xcDrop(d, n);
  d.if[k] = null;
  if (d.sw) delete d.sw[k];
  ['desc', 'dup', 'spd', 'bw', 'mtu', 'ipmtu', 'helper', 'nat', 'hsrp', 'v6', 'v6x', 'nocdpi', 'ocost', 'oprio', 'ohello', 'odead', 'onet', 'oifa', 'oauth'].forEach(f => { if (d[f]) delete d[f][k] });
  ['in', 'out'].forEach(x => { if (d.acg) delete d.acg[k + x]; if (d.v6f) delete d.v6f[k + x] });
  if (d.t == 'rt') (d.down = d.down || {})[k] = 1;
  say('Interface ' + ifLong(d, k) + ' set to default configuration');
  return ok()
};

/* ---------- ACL ---------- */
const PNUM = { 'ftp-data': 20, ftp: 21, ssh: 22, telnet: 23, smtp: 25, tacacs: 49, domain: 53, bootps: 67, bootpc: 68, tftp: 69, gopher: 70, finger: 79, www: 80, pop2: 109, pop3: 110, sunrpc: 111, nntp: 119, ntp: 123, 'netbios-ns': 137, 'netbios-dgm': 138, 'netbios-ss': 139, snmp: 161, snmptrap: 162, bgp: 179, irc: 194, isakmp: 500, exec: 512, login: 513, cmd: 514, syslog: 514, lpd: 515, rip: 520, uucp: 540, 'non500-isakmp': 4500 };
const APROTO = ['ip', 'icmp', 'tcp', 'udp', 'ospf', 'eigrp', 'gre', 'esp', 'ahp', 'igmp', 'ipinip', 'nos', 'pim', 'pcp'],
  ICMPT = ['echo', 'echo-reply', 'unreachable', 'time-exceeded', 'ttl-exceeded', 'host-unreachable', 'net-unreachable', 'port-unreachable', 'packet-too-big', 'redirect', 'traceroute', 'administratively-prohibited', 'source-quench', 'parameter-problem', 'nd-na', 'nd-ns', 'router-advertisement', 'router-solicitation', 'echo-request'],
  AOPT = ['log', 'log-input', 'established', 'fragments', 'syn', 'ack', 'fin', 'rst', 'psh', 'urg', 'dscp', 'precedence', 'tos', 'time-range', 'reflect', 'ttl', 'option'];
const isExt = n => +n >= 100 && +n <= 199 || +n >= 2000 && +n <= 2699;
/* the number an ACL is kept under: a number is itself, a name gets a free one (d.an) */
function aclId(d, name, ext) {
  if (/^\d+$/.test(name) && !d.an?.[name]) return name;
  d.an = d.an || {};
  if (!d.an[name]) { let i = ext ? 100 : 1; while (d.acl?.[i] || Object.values(d.an).includes(String(i)) || xcHas(d, '\u0001', 'acl ' + i)) i++; d.an[name] = String(i) }
  return d.an[name]
}
/* the words after permit/deny. Returns {rule} | {bad: index of the wrong word} | {inc: true} */
/* short words of an ACL line: perm tcp any any eq teln, esta, rang */
const ACEW = ['established', 'log', 'log-input', 'range', 'eq', 'neq', 'gt', 'lt', 'fragments', 'dscp', 'precedence', 'time-range', 'echo', 'echo-reply', 'unreachable', 'host', 'any'];
function aceFull(a, ext, v6) {
  return a.map((x, i) => {
    const w = x.toLowerCase(), L = ext && !i ? (v6 ? ['ipv6', ...APROTO.slice(1)] : APROTO) : /^(eq|neq|gt|lt|range)$/i.test(a[i - 1] || '') ? Object.keys(PNUM) : ACEW, h = L.filter(k => k.startsWith(w));
    return w.length < 2 || !/^[a-z]/.test(w) || L.includes(w) || h.length != 1 || /^time-range$/i.test(a[i - 1] || '') ? x : h[0]
  })
}
function aceParse(a, ext, v6) {
  a = aceFull(a, ext, v6);
  let i = 0, r = {};
  const adr = () => {
    const x = (a[i] || '').toLowerCase();
    if (!x) return null;
    if ('any'.startsWith(x) && x.length > 1) { i++; return v6 ? { a: '::', len: 0 } : { ip: '0.0.0.0', w: 4294967295 } }
    if (v6) {
      if ('host'.startsWith(x) && x.length > 1) { const h = a[i + 1]; if (h == null) { i++; return null } if (n6(h) == null) { i++; return 0 } i += 2; return { a: h, len: 128 } }
      if (n6(x) == null || !/\/\d+$/.test(x)) return 0;
      i++; return { a: x.split('/')[0], len: +x.split('/')[1] }
    }
    if ('host'.startsWith(x) && x.length > 1) { const h = a[i + 1]; if (h == null) { i++; return null } if (num(h) == null) { i++; return 0 } i += 2; return { ip: h, w: 0 } }
    if (num(x) == null) return 0;
    if (!ext) { i++; if (a[i] != null && num(a[i]) != null) return { ip: x, w: num(a[i++]) }; return { ip: x, w: 0 } }
    if (a[i + 1] == null) { i++; return null }
    if (num(a[i + 1]) == null) { i++; return 0 }
    i += 2; return { ip: x, w: num(a[i - 1]) }
  };
  const port = () => {
    const op = (a[i] || '').toLowerCase();
    if (!/^(eq|gt|lt|neq|range)$/.test(op)) return undefined;
    i++;
    const v = [], need = op == 'range' ? 2 : 1, max = op == 'eq' || op == 'neq' ? 10 : need;
    while (v.length < max && a[i] != null) {
      const s = a[i].toLowerCase(), n = /^\d+$/.test(s) ? +s : PNUM[s] ?? null;
      if (n == null || n > 65535) break;
      v.push(n); i++
    }
    if (v.length < need) return a[i] == null ? null : 0;
    return { op, a: op == 'range' ? v.sort((x, y) => x - y) : v }
  };
  const fail = v => v === null ? { inc: true } : v === 0 ? { bad: i } : null;
  let e;
  if (!ext) {
    const s = adr();
    if ((e = fail(s))) return e;
    Object.assign(r, s)
  } else {
    const p = (a[i] || '').toLowerCase(), k = v6 ? ['ipv6', ...APROTO.slice(1)] : APROTO;
    if (!p) return { inc: true };
    if (!k.includes(p) && !(/^\d+$/.test(p) && +p < 256)) return { bad: 0 };
    r.proto = { 1: 'icmp', 6: 'tcp', 17: 'udp', 88: 'eigrp', 89: 'ospf', 47: 'gre' }[p] || p; i++;
    r.s = adr(); if ((e = fail(r.s))) return e;
    const l4 = r.proto == 'tcp' || r.proto == 'udp';
    if (l4 && (r.sp = port()) !== undefined && (e = fail(r.sp))) return e;
    r.t = adr(); if ((e = fail(r.t))) return e;
    if (l4 && (r.dp = port()) !== undefined && (e = fail(r.dp))) return e;
    if (r.dp?.op == 'eq' && r.dp.a.length == 1) r.port = r.dp.a[0];
    if (r.proto == 'icmp' && a[i] && !AOPT.includes(a[i].toLowerCase())) {
      const x = a[i].toLowerCase();
      if (ICMPT.includes(x)) r.icmp = x;
      else if (/^\d+$/.test(x) && +x < 256) r.icmp = { 0: 'echo-reply', 3: 'unreachable', 8: 'echo', 11: 'time-exceeded' }[x] || x;
      else return { bad: i };
      i++; if (/^\d+$/.test(a[i] || '')) i++
    }
  }
  while (a[i] != null) {
    const x = a[i].toLowerCase();
    if (!AOPT.includes(x) || !ext && !/^log/.test(x)) return { bad: i };
    if (x == 'established') { if (r.proto != 'tcp') return { bad: i }; r.est = true }
    if (/^(syn|ack|fin|rst|psh|urg)$/.test(x) && r.proto != 'tcp') return { bad: i };
    if (/^(dscp|precedence|tos|time-range|reflect|ttl|option)$/.test(x)) { if (a[i + 1] == null) return { inc: true }; if (/^(dscp|precedence|tos|option)$/.test(x)) r.never = true; i++ }
    i++
  }
  Object.keys(r).forEach(k => r[k] === undefined && delete r[k]);
  return { rule: r }
}
/* add one line (words after the ACL name). at = index of the first word in what was typed */
function aceAdd(X, id, w, at) {
  const { d, say, bad } = X;
  let seq = null, A = d.acl?.[id] || [];
  if (/^\d+$/.test(w[0])) { seq = +w[0]; w = w.slice(1); at++ }
  const act = w[0].toLowerCase();
  let e;
  if (act == 'remark') e = { rem: w.slice(1).join(' ') };
  else {
    w = [w[0], ...aceFull(w.slice(1), isExt(id))];
    const p = aceParse(w.slice(1), isExt(id));
    if (p.inc) return say('% Incomplete command.'), true;
    if (p.bad != null) return bad(at + 1 + p.bad);
    e = { ...p.rule, ok: act == 'permit', text: w.slice(1).join(' ') }
  }
  if (seq != null && A.some(r => r.seq == seq)) return say('% Duplicate sequence number'), true;
  if (seq == null && e.rem == null && A.some(r => r.rem == null && r.ok == e.ok && r.text == e.text)) return true;
  snap();
  aceSeq(A);
  if (e.rem == null || seq != null) e.seq = seq ?? Math.max(0, ...A.map(r => r.seq || 0)) + 10;
  let i = seq == null ? A.length : A.findIndex(r => r.seq > seq);
  if (i < 0) i = A.length;
  A.splice(i, 0, e);
  (d.acl = d.acl || {})[id] = A;
  return X.ok()
}
/* old labs have no sequence numbers */
function aceSeq(A) { let n = 0; A.forEach(r => { if (r.rem != null) return; r.seq = r.seq ?? n + 10; n = r.seq }) }
function aceDel(X, id, w) {
  const { d, say } = X, A = d.acl?.[id] || [];
  aceSeq(A);
  const i = /^\d+$/.test(w[0]) && w.length == 1 ? A.findIndex(r => r.seq == +w[0]) : w[0] == 'remark' ? A.findIndex(r => r.rem != null && (w.length == 1 || r.rem == w.slice(1).join(' '))) : A.findIndex(r => r.rem == null && r.ok == (w[0] == 'permit') && r.text == w.slice(1).join(' '));
  if (i < 0) return /^\d+$/.test(w[0]) && w.length == 1 ? say('% Sequence number does not exist.') : 0, true;
  snap(); A.splice(i, 1);
  return X.ok()
}
CX.acl = X => {
  const { d, w, no, say, bad } = X, id = w[1];
  if (+id > 199 && +id < 1300) return bad(1);
  if (no) { if (!d.acl?.[id]) return true; if (w.length > 2 && !X.d.acl) return true; snap(); delete d.acl[id]; return X.ok() }
  if (w.length < 3) return say('% Incomplete command.'), true;
  const a = w[2].toLowerCase(), k = a && ['permit', 'deny', 'remark'].find(x => x.startsWith(a));
  if (!k) return bad(2);
  return aceAdd(X, id, [k, ...w.slice(3)], 2)
};
CX.aclN = X => {
  const { d, m, w, no, say, bad } = X, ext = w[2] == 'extended', nm = w[3];
  if (/^\d+$/.test(nm) && (isExt(nm) != ext || +nm > 199 && +nm < 1300 || +nm > 2699 || +nm < 1)) return say('% Invalid access list name.'), true;
  if (d.an?.[nm] && isExt(d.an[nm]) != ext) return say('%A named ' + (ext ? 'standard' : 'extended') + ' IP access list with this name already exists'), true;
  if (no) {
    const id = d.an?.[nm] || nm;
    snap(); if (d.acl) delete d.acl[id]; if (d.an) delete d.an[nm];
    return X.ok()
  }
  snap();
  const id = aclId(d, nm, ext);
  (d.acl = d.acl || {})[id] = d.acl[id] || [];
  ['range', 's', 'svi', 'lo', 'proto', 'x'].forEach(k => delete m[k]);
  m.m = 'a'; m.aid = id;
  return X.ok()
};
CX.ace = X => {
  const { d, m, w, no, say } = X;
  if (w[0] == 'evaluate') return no ? aceDel(X, m.aid, w) : aceEval(X);
  if (no) return aceDel(X, m.aid, w);
  if (w.length < 2) return say('% Incomplete command.'), true;
  return aceAdd(X, m.aid, w, 0)
};
const aceEval = X => { snap(); (X.d.acl[X.m.aid] = X.d.acl[X.m.aid] || []).push({ rem: null, ev: X.w[1], ok: true, s: { ip: '0.0.0.0', w: 0 }, t: { ip: '0.0.0.0', w: 0 }, proto: 'ip', never: true, text: '' }); return X.ok() };
CX.aclRe = ({ d, w, ok, say }) => {
  const A = d.acl?.[d.an?.[w[3]] || w[3]];
  if (!A) return say('% Access-list ' + w[3] + ' does not exist'), true;
  snap(); let n = +w[4]; A.forEach(r => { if (r.rem == null) { r.seq = n; n += +w[5] } });
  return ok()
};
/* running-config lines of all the ACLs (routers and switches) */
function cfgAcls(d) {
  const o = [], N = aclNm(d);
  for (const n in d.acl || {}) {
    const ln = r => r.ev ? 'evaluate ' + r.ev : r.rem != null ? 'remark ' + r.rem : (r.ok ? 'permit ' : 'deny ') + r.text;
    if (N[n]) o.push('ip access-list ' + (isExt(n) ? 'extended ' : 'standard ') + N[n], ...d.acl[n].map(r => ' ' + ln(r)));
    else d.acl[n].forEach(r => o.push('access-list ' + n + ' ' + ln(r)))
  }
  return o
}
const cIfErr = (X, h) => (X.say(CARET + (h ? '\n' + h : '')), true);
/* interfaces that can have an IP address: routers, SVIs, routed ports */
const cL3 = (d, m) => d.t == 'rt' || !!m.svi || m.lo != null || (m.range || [m.p]).every(p => d.sw?.[p]?.routed);
CX.accGrp = X => {
  const { d, m, w, no, ok } = X, id = no ? d.an?.[w[2]] || w[2] : aclId(d, w[2], true), dir = w[3] || 'in';
  if (d.t == 'sw' && !cL3(d, m) && dir == 'out') return cIfErr(X, 'רמז: בפורט רגיל של סוויץ\' אפשר לשים ACL רק בכיוון in.');
  snap(); d.acg = d.acg || {};
  cKeys(d, m).forEach(k => { if (!no) d.acg[k + dir] = id; else if (d.acg[k + dir] == id) delete d.acg[k + dir] });
  return ok()
};
CX.accCls = X => {
  const { d, m, w, no } = X;
  if (w[2] != 'in') return;
  snap();
  const l = d.lines[m.line] = d.lines[m.line] || {};
  if (no) delete l.acl; else l.acl = w[1];
  xcDel(d, 'line ' + m.line, 'access-class ' + w[1] + ' in');
  if (!no && w[3]) xcAdd(d, 'line ' + m.line, X.line, X.line);
  return X.ok()
};
/* IPv6 ACL */
CX.acl6 = X => {
  const { d, m, w, no } = X, n = w[2];
  snap();
  if (no) { if (d.acl6) delete d.acl6[n]; return X.ok() }
  (d.acl6 = d.acl6 || {})[n] = d.acl6[n] || [];
  xEnter(m, 'acl6', 'ipv6 access-list ' + n);
  return X.ok()
};
CX.ace6 = X => {
  const { d, m, no, say, bad } = X, A = d.acl6[m.x.path.split(' ')[2]] = d.acl6[m.x.path.split(' ')[2]] || [];
  let w = X.w, seq = null, at = 0;
  if (w[0] == 'sequence') { seq = +w[1]; w = w.slice(2); at = 2 }
  if (w[0] != 'remark' && w.length > 1) w = [w[0], ...aceFull(w.slice(1), true, true)];
  const text = w.slice(1).join(' ');
  if (no) { snap(); const i = A.findIndex(r => seq != null ? r.seq == seq : r.text == text && r.act == w[0]); if (i >= 0) A.splice(i, 1); return X.ok() }
  if (!w.length || w.length < 2) return say('% Incomplete command.'), true;
  let e = { act: w[0], text };
  if (w[0] == 'remark') e.rem = text;
  else {
    let a = w.slice(1), short = n6(a[0]) != null || /^(any|host)$/.test(a[0]);
    const p = aceParse(short ? ['ipv6', ...a] : a, true, true);
    if (p.inc) return say('% Incomplete command.'), true;
    if (p.bad != null) return bad(at + 1 + p.bad - (short ? 1 : 0));
    Object.assign(e, p.rule, { ok: w[0] == 'permit' });
    if (short) e.text = 'ipv6 ' + text
  }
  snap();
  e.seq = seq ?? Math.max(0, ...A.map(r => r.seq || 0)) + 10;
  A.push(e); A.sort((a, b) => a.seq - b.seq);
  return X.ok()
};
CX.v6filt = ({ d, m, w, no, ok }) => { snap(); d.v6f = d.v6f || {}; cKeys(d, m).forEach(k => { if (no) delete d.v6f[k + w[3]]; else d.v6f[k + w[3]] = w[2] }); return ok() };

/* ---------- interfaces ---------- */
/* interface range f0/1 - 5 , f0/7 | vlan 1 - 3 | g0/1 - 2 */
CX.range = X => {
  if (X.no) return X.bad(1);
  const { d, m, w, say, bad } = X, txt = w.slice(2).join(' ').toLowerCase().replace(/\s*-\s*/g, '-').replace(/\s*,\s*/g, ','), P = [], V = [];
  for (const part of txt.split(',')) {
    let r = part.match(/^vlan\s*(\d+)(?:-(?:vlan\s*)?(\d+))?$/);
    if (r) { for (let v = +r[1]; v <= +(r[2] || r[1]); v++) V.push(v); continue }
    r = part.match(/^([a-z]+\s*(?:\d+\/)+)(\d+)(?:-(?:[a-z]+\s*(?:\d+\/)+)?(\d+))?$/);
    if (!r) return bad(2);
    for (let n = +r[2]; n <= +(r[3] || r[2]); n++) { const p = ifIdx(d, r[1].replace(/\s/g, '') + n); if (p == null) return bad(2); P.push(p) }
    if (r[3] && +r[3] < +r[2]) return bad(2)
  }
  if (!P.length && !V.length) return bad(2);
  ['s', 'svi', 'lo', 'x', 'po', 'svir', 'range', 'proto'].forEach(k => delete m[k]);
  m.m = 'i';
  if (V.length) { if (d.t != 'sw') return bad(2); snap(); d.svi = d.svi || {}; V.forEach(v => d.svi[v] = d.svi[v] || { ip: '', mask: '' }); m.svir = V; m.svi = V[0]; m.p = 0 }
  else { m.range = P; m.p = P[0] }
  return X.ok()
};
CX.noIf = X => {
  const { d, m, w, no, say } = X, n = w.length > 2 ? cIfName(d, w.slice(1).join('')) : w[1];
  if (!no) {
    if (d.t == 'rt' && /^Vlan/.test(n)) return X.bad(1);
    if (/^Port/.test(n)) return CX.po({ ...X, w: ['interface', 'port-channel', n.slice(12)] });
    if (/^(Tun|Null|Dial)/.test(n)) {
      if (d.t == 'sw' && (!isL3m(d) || /^Dial/.test(n))) return X.bad(1);
      const l = 'interface ' + n; snap();
      if (!/^Null/.test(n)) xcAdd(d, '', l, l);
      xEnter(m, 'vif', l);
      return X.ok()
    }
    return X.go(X.c) || true
  }
  if (/^Loop/.test(n)) { xcDrop(d, 'interface ' + n); return 'no interface loopback ' + n.slice(8) }
  if (/^Vlan/.test(n)) { snap(); if (d.svi) delete d.svi[n.slice(4)]; xcDrop(d, 'interface ' + n); return X.ok() }
  if (/^[A-Z]/.test(n)) { snap(); const had = d.po?.[n.replace(/\D/g, '')]; if (/^Port/.test(n)) { if (d.po) delete d.po[n.slice(12)]; for (const p in d.sw || {}) if (d.sw[p].ch?.n == +n.slice(12)) delete d.sw[p].ch } xcDel(d, '', 'interface ' + n); return X.ok() }
  const [b, v] = n.split('.');
  if (!v) return say('% Removal of physical interfaces is not permitted'), true;
  const p = ifIdx(d, b);
  snap(); d.sub = (d.sub || []).filter(s => !(s.p == p && (s.n ?? s.v) == +v)); xcDrop(d, 'interface ' + n);
  return X.ok()
};
CX.sviNo = X => X.no ? CX.noIf({ ...X, w: ['interface', 'Vlan' + X.w[2]] }) : X.go(X.c) || true;
/* interface port-channel: d.po[N] = the settings of the bundle (like a port in d.sw); every command also goes to the member ports */
CX.po = X => {
  const { d, m, w, no } = X, n = +w[2];
  if (no) return CX.noIf({ ...X, w: ['interface', 'Port-channel' + n] });
  if (d.t == 'rt') { X.line = 'interface Port-channel' + n; snap(); xcAdd(d, '', X.line, X.line); xEnter(m, 'vif', X.line); return X.ok() }
  snap(); d.po = d.po || {}; d.po[n] = d.po[n] || {};
  ['s', 'svi', 'lo', 'x', 'svir', 'range', 'proto'].forEach(k => delete m[k]);
  m.m = 'i'; m.po = n; m.p = poMembers(d, n)[0] ?? 0;
  return X.ok()
};
const poMembers = (d, n) => Object.keys(d.sw || {}).filter(p => d.sw[p].ch?.n == n).map(Number);
const poFake = (d, n) => ({ id: d.id, t: 'sw', name: d.name, model: d.model, l3: d.l3, if: d.po[n].ip ? [d.po[n].ip] : [], routes: [], vlans: d.vlans, sw: { 0: d.po[n].sw || {} }, desc: d.po[n].desc ? { 0: d.po[n].desc } : {}, xc: d.po[n].xc ? { 'interface f0/1': d.po[n].xc } : {} });
function cPoRun(d, c, m, say) {
  const t = check(c, d, 'i').t || c;
  if (/^(no )?channel-/.test(t)) return cIfErr({ say });
  const n = m.po, f = poFake(d, n), msgs = [], M = poMembers(d, n), m2 = { m: 'i', p: 0 };
  if (cFind(d, 'c', t.replace(/^no /, '').split(' '), /^no /.test(t)) && !cFind(d, 'i', t.replace(/^no /, '').split(' '), /^no /.test(t))) { delete m.po; m.m = 'c'; return null }
  const cap = s => msgs.push(s);
  const res = extra(f, c, m2, cap);
  if (res == null) return null;
  if (msgs.some(s => /^%? ?Invalid|% (Invalid|Incomplete)|rejected/m.test(s))) { say(msgs.join('\n')); return true }
  if (m2.m != 'i') { delete m.po; return null }
  d.po[n] = { sw: f.sw[0], desc: f.desc?.[0], xc: f.xc?.['interface f0/1'], ip: f.if[0] };
  if (f.vlans) d.vlans = f.vlans;
  if (/^(no )?shutdown/.test(t)) (d.po[n].off = !/^no/.test(t), d.po[n].sw = { ...d.po[n].sw, off: d.po[n].off });
  M.forEach(p => extra(d, c, { m: 'i', p }, () => {}));
  if (msgs.length && !/^description/.test(t)) say(msgs.filter(s => !/portfast/i.test(s)).join('\n'));
  save(); draw();
  return true
}
function cfgPo(d, L) {
  Object.keys(d.po || {}).forEach(n => {
    const T = config(poFake(d, n)).split('\n'), i = T.indexOf('interface f0/1'), b = [];
    if (i >= 0) for (let j = i + 1; j < T.length && T[j][0] == ' '; j++) b.push(T[j]);
    const at = L.findIndex(l => /^interface /.test(l));
    L.splice(at < 0 ? L.length : at, 0, 'interface Port-channel' + n, ...b)
  });
  return L
}
CX.desc = X => {
  const { d, m, w, no, ok } = X, k = m.svi ? 'svi' : m.s ? 'sub' : null;
  const txt = (X.c.match(/^\s*desc\S*\s+(.+)$/i) || [])[1];
  if (k == 'svi') { snap(); if (no) delete d.svi[m.svi].desc; else d.svi[m.svi].desc = txt; xcDel(d, 'interface Vlan' + m.svi, 'description'); if (!no) xcAdd(d, 'interface Vlan' + m.svi, 'description ' + txt, 'description'); return ok() }
  if (k == 'sub') return;
  return X.go(X.c) || true
};
CX.shut = X => {
  const { d, m, no, ok, say } = X;
  if (m.svi) {
    const s = d.svi[m.svi];
    if (!!s.off == !no) return true;
    snap(); if (no) delete s.off; else s.off = true;
    say('%LINK-' + (no ? '3-UPDOWN' : '5-CHANGED') + ': Interface Vlan' + m.svi + ', changed state to ' + (no ? 'up' : 'administratively down'));
    return ok()
  }
  if (m.s && m.lo == null) { const s = (d.sub || []).find(s => s.p == m.p && s.v == (m.v ?? m.s)); if (!s) return X.go(X.c) || true; snap(); if (no) delete s.off; else s.off = true; return ok() }
  return X.go(X.c) || true
};
CX.cdpIf = X => X.m.svi || X.m.s ? true : (X.go(X.c), true);
CX.sec = X => {
  const { d, m, w, no, say, ok } = X;
  if (!cL3(d, m)) return cIfErr(X);
  const o = m.svi ? d.svi[m.svi] : m.lo != null ? d.lo[m.lo] : m.s ? (d.sub || []).find(s => s.p == m.p && s.v == (m.v ?? m.s)) : iface(d, m.p);
  if (!o) return cIfErr(X);
  if (no) { snap(); o.sec = (o.sec || []).filter(s => s.ip != w[2]); return ok() }
  if (typeof m.p == 'number' && !m.svi && m.lo == null && !m.s) {
    const clash = ips(d).find(f => f.p !== m.p && (same(f.ip, w[2], f.mask) || same(f.ip, w[2], w[3])));
    if (clash) return say('% ' + netOf(w[2], w[3]) + ' overlaps with ' + ifName(d, clash)), true
  }
  snap(); (o.sec = (o.sec || []).filter(s => s.ip != w[2])).push({ ip: w[2], mask: w[3] });
  return ok()
};
/* DHCP client: routers (older layer), routed ports and SVIs */
CX.ipDhcp = X => {
  const { d, m, no, say, ok } = X;
  if (d.t == 'rt' && !m.s) return X.go(X.c) || true;
  if (!cL3(d, m)) return cIfErr(X);
  const f = m.svi ? d.svi[m.svi] : m.s ? (d.sub || []).find(s => s.p == m.p && s.v == (m.v ?? m.s)) : iface(d, m.p);
  if (!f) return cIfErr(X);
  snap();
  if (no) { delete f.dhcp; f.ip = ''; return ok() }
  let g = null;
  if (m.svi) { for (const p of cPorts(d)) if (!g && (d.sw?.[p]?.mode == 'trunk' || (d.sw?.[p]?.vlan || 1) == m.svi)) g = dhcpOnPort(d, p, +m.svi) } else g = dhcpOnPort(d, m.p, m.s ? m.v ?? m.s : 1);
  f.dhcp = true; f.ip = g?.ip || ''; f.mask = g?.mask || '';
  if (g) say('%DHCP-6-ADDRESS_ASSIGN: Interface ' + keyNm(d, cKeys(d, m)[0]) + ' assigned DHCP address ' + g.ip + ', mask ' + g.mask + ', hostname ' + d.name);
  return ok()
};
CX.ipNo = X => { if (!X.no) return X.say('% Incomplete command.'), true; const { d, m } = X; if (d.t == 'rt' && !m.s && !m.svi && m.lo == null && d.if[m.p]) delete d.if[m.p].sec; return 'no ip address' };
CX.helper = X => {
  const { d, m, w, no, ok } = X;
  if (!cL3(d, m)) return cIfErr(X, 'רמז: ip helper-address כותבים בממשק עם כתובת IP: בנתב, ב-interface vlan או בפורט מנותב.');
  snap(); d.helper = d.helper || {};
  cKeys(d, m).forEach(k => {
    const path = cPaths(d, m)[0];
    if (no) { if (d.helper[k] == w[2]) delete d.helper[k]; xcDel(d, path, X.line) }
    else if (d.helper[k] && d.helper[k] != w[2]) xcAdd(d, path, X.line, X.line);
    else d.helper[k] = w[2]
  });
  return ok()
};
CX.ipMtu = X => X.d.t == 'rt' && !X.m.s && X.m.lo == null && !X.no ? (X.go(X.c), true) : undefined;
CX.ripV = X => X.bad(2);
CX.natIf = ({ d, m, w, no, ok }) => { snap(); d.nat = d.nat || {}; cKeys(d, m).forEach(k => { if (no) delete d.nat[k]; else d.nat[k] = w[2] }); return ok() };
CX.noEnc = X => { if (!X.no) return X.go(X.c) || true; const { d, m } = X; snap(); d.sub = (d.sub || []).filter(s => !(s.p == m.p && s.v == (m.v ?? m.s))); return X.ok() };
CX.bwSw = X => { if (X.no) return; snap(); X.d.bw = X.d.bw || {}; cKeys(X.d, X.m).forEach(k => X.d.bw[k] = +X.w[1]) };
/* IPv6 on every kind of interface: d.v6 is kept by interface key */
const v6Run = X => { const { d, m, c, say } = X, k = cKeys(d, m)[0], m2 = { ...m, p: k, s: 0, svi: 0, lo: undefined }; if (m.lo != null) return X.go(c) || true; X.next(d, c, m2, say); return true };
CX.v6on = X => { if (!cL3(X.d, X.m)) return cIfErr(X); return v6Run(X) };
CX.v6x = ({ d, m, w, no, say, ok, ...X }) => {
  if (!cL3(d, m)) return cIfErr({ say });
  if (w[3] == 'link-local' && !isLL6(w[2])) return say('% Invalid link-local address'), true;
  snap(); d.v6x = d.v6x || {};
  cKeys(d, m).forEach(k => { const x = d.v6x[k] = d.v6x[k] || {}, f = w[3] == 'link-local' ? 'll' : w[1] == 'enable' ? 'en' : 'auto'; if (no) delete x[f]; else x[f] = f == 'll' ? w[2].toUpperCase() : true });
  return ok()
};
CX.v6ospf = X => { const { d, m, w, no, say, ok } = X, k = cKeys(d, m)[0]; if (m.lo != null) return cIfErr(X); if (!d.v6?.[k] && !d.v6x?.[k]) return say('% Configure ipv6 address first'), true; if (no) { snap(); if (d.v6?.[k]) delete d.v6[k].area; return ok() } return v6Run(X) };

/* ---------- HSRP / VRRP / GLBP ---------- */
CX.fhrp = X => {
  const { d, m, no, say, ok, bad } = X, w = X.w.slice(), kind = w[0] == 'standby' ? undefined : w[0];
  if (!cL3(d, m)) return cIfErr(X, 'רמז: את הכתובת הווירטואלית מגדירים בממשק עם כתובת IP: בנתב, ב-interface vlan או בפורט מנותב.');
  const g = /^\d+$/.test(w[1]) ? +w[1] : 0, i = /^\d+$/.test(w[1]) ? 2 : 1, k = w[i], base = String(cKeys(d, m)[0]);
  if (kind == undefined && g > 255 && !/version 2/.test(xcHas(d, cPaths(d, m)[0], 'standby version') || '')) return say('% Group number must be between 0 and 255 for standby version 1'), true;
  snap();
  const H = d.hsrp = d.hsrp || {}, tag = (kind || '') + g;
  let key = Object.keys(H).find(q => hBase(q) == base && H[q].g == g && H[q].k == kind);
  if (no && !k) { if (key != null) delete H[key]; return ok() }
  if (key == null) { if (no) return true; key = base in H ? base + ':' + tag : base; H[key] = { g, ...(kind ? { k: kind } : {}), ...(kind == 'vrrp' ? { pre: true } : {}) } }
  const h = H[key];
  if (k == 'ip') {
    if (no) delete h.ip;
    else {
      const o = hsrpIf(d, key) || {}, f = m.svi ? d.svi[m.svi] : m.s ? (d.sub || []).find(s => s.p == m.p && s.v == (m.v ?? m.s)) : d.if[m.p];
      if (!w[i + 1]) h.ip = h.ip || '';
      else if (f?.ip == w[i + 1] && kind != 'vrrp') return say('% Address ' + w[i + 1] + ' cannot equal interface IP address'), true;
      else if (f?.ip && !same(f.ip, w[i + 1], f.mask)) { h.ip = w[i + 1]; say('% Warning: address is not within a subnet on this interface') }
      else h.ip = w[i + 1]
    }
  } else if (k == 'priority') { if (no) delete h.pri; else h.pri = +w[i + 1] }
  else if (k == 'preempt') { if (no) { delete h.pre; delete h.del } else { h.pre = true; h.del = +wAfter(w, 'minimum') || undefined } }
  else if (k == 'track') {
    const what = w[i + 1];
    h.tr = (h.tr || []).filter(t => t[0] != what);
    if (!no) h.tr.push([what, w.at(-1) == 'shutdown' ? 255 : +(wAfter(w, 'decrement') || w[i + 2] || 10)])
  } else {
    h.x = (h.x || []).filter(x => x != k && !x.startsWith(k + ' '));
    if (!no) h.x.push(w.slice(i).join(' '))
  }
  return ok()
};
/* tracked thing (interface name or object number) is up? */
function trackUp(d, w) {
  if (!/^\d+$/.test(w)) { const k = keyOfNm(d, w); return k != null && stOf(d, typeof k == 'string' && /^\d/.test(k) ? parseInt(k) : k)[1] == 'up' }
  const l = xcL(d, '').find(x => x.startsWith('track ' + w + ' '))?.split(' ');
  if (!l) return false;
  if (l[2] == 'interface') return trackUp(d, l[3]);
  if (l[3] == 'sla') return slaUp(d, l[4]);
  if (l[3] == 'route') return !!ribOf({ ...d, routes: (d.routes || []).filter(r => !r.trk) }).find(r => r.net == l[4] && r.mask == l[5]);
  if (l[2] == 'list') { const o = xcL(d, l.join(' ')).filter(x => /^object/.test(x)).map(x => trackUp(d, x.split(' ')[1]) != / not$/.test(x)); return o.length > 0 && (/ or$/.test(l.join(' ')) ? o.some(Boolean) : o.every(Boolean)) }
  return false
}
/* the probe of ip sla N: running (scheduled) and its target answers. The static routes that depend on it do not count */
let slaBusy = false;
const slaOp = (d, n) => xcL(d, 'ip sla ' + n)[0];
function slaUp(d, n) {
  const t = slaOp(d, n)?.split(' ')[1];
  if (!t || slaBusy || !xcHas(d, '', 'ip sla schedule ' + n)) return false;
  const sv = [SRC, DST, PROTO, PORT, NAT, TRON, BACK, CNT, BPORT];
  slaBusy = true;
  try { TRON = null; const r = d.routes; d.routes = (r || []).filter(x => !x.trk); try { return ping(d, t) } finally { d.routes = r } }
  finally { slaBusy = false; [SRC, DST, PROTO, PORT, NAT, TRON, BACK, CNT, BPORT] = sv }
}

/* ---------- NAT ---------- */
CX.pf = ({ d, w, no, ok }) => {
  const [proto, local, lp] = [w[5], w[6], +w[7]], gif = w[8] == 'interface' ? ifIdx(d, w[9]) : null, global = gif == null ? w[8] : undefined, gp = +(gif == null ? w[9] : w[10]);
  snap();
  d.pf = (d.pf || []).filter(x => !(x.proto == proto && x.gp == gp && (gif == null ? x.global == global : x.gif == gif)));
  if (!no) d.pf.push({ proto, local, lp, gp, ...(gif == null ? { global } : { gif }) });
  return ok()
};
CX.natPool = ({ d, w, no, ok, say }) => {
  if (no) { if (d.dyn?.pool == w[3]) return say('%Pool ' + w[3] + ' in use, cannot destroy'), true; snap(); if (d.npools) delete d.npools[w[3]]; return ok() }
  if (w.length < 6) return say('% Incomplete command.'), true;
  const n = +w[7], mask = [24, 16, 8, 0].map(s => (4294967295 << (32 - n)) >>> 0 >>> s & 255).join('.');
  return 'ip nat pool ' + w.slice(3, 6).join(' ') + ' netmask ' + mask
};
CX.natList = X => {
  const { d, w, no, say, ok } = X, id = aclId(d, w[5], true);
  if (no) { snap(); if (d.pat?.list == id && w[6] == 'interface') delete d.pat; if (d.dyn?.list == id && w[6] == 'pool') delete d.dyn; d.ntab = []; return ok() }
  if (w[6] == 'pool') return 'ip nat inside source list ' + id + ' ' + w.slice(6).join(' ');
  const k = keyOfNm(d, w[7]);
  snap(); d.pat = { list: id, port: typeof k == 'number' ? k : parseInt(k) };
  return ok()
};
CX.plist = X => { const L = xcL(X.d, '').filter(l => l.startsWith('ip prefix-list ' + X.w[2] + ' seq ')).map(l => +l.split(' ')[4]); if (!X.no) X.line = 'ip prefix-list ' + X.w[2] + ' seq ' + (Math.max(0, ...L) + 5) + ' ' + X.w.slice(3).join(' '); X.sp = { ...X.sp }; snap(); if (X.no) { const v = X.w.slice(3).join(' '); (xcL(X.d, '')).filter(l => l.startsWith('ip prefix-list ' + X.w[2] + ' seq ') && l.endsWith(v)).forEach(l => xcDel(X.d, '', l)) } else xcAdd(X.d, '', X.line, X.line); return X.ok() };
CX.rmap = X => { const { d, m, w, no } = X, l = 'route-map ' + w[1] + ' ' + (w[2] || 'permit') + ' ' + (w[3] || 10); snap(); if (no) xcDel(d, '', w.length < 3 ? 'route-map ' + w[1] : l); else { xcAdd(d, '', l, l); xEnter(m, 'rmap', l) } return X.ok() };
CX.eigN = X => { const { d, m, w, no } = X; if (/^\d+$/.test(w[2])) { if (no) xcDrop(d, 'router eigrp ' + w[2]); X.go(X.c); return true } const l = 'router eigrp ' + w[2]; snap(); if (no) xcDel(d, '', l); else { xcAdd(d, '', l, l); xEnter(m, 'eign', l) } return X.ok() };
CX.afExit = X => { X.m.x = X.m.x.up || X.m.x; return true };
CX.eig6sh = () => {};
CX.ipRt = X => {
  if (X.no && X.d.t == 'sw' && !X.d.l3) return true; X.go(X.c); if (X.w[1] == 'cef') return true; if (X.d.t == 'rt') { snap(); xcDel(X.d, '', 'no ip routing'); if (X.no) xcAdd(X.d, '', 'no ip routing', 'no ip routing'); X.ok() } return true };
CX.lic = X => { X.say(X.d.t == 'rt' ? '% use \'write\' command to make license boot config take effect on next boot' : 'License activation will take effect after reload.') };

/* ---------- DHCP pools (routers and switches): d.pools = [{name, net, mask, gw, dns, host}], other lines in d.xc ---------- */
const hwOf = s => String(s || '').replace(/[^0-9a-f]/gi, '').toLowerCase();
/* the pool that serves client c on the network of interface f: first a reservation for this MAC, then the pool of the network */
function poolFor(x, f, c) {
  if (x.nodhcp) return null;
  const L = x.pools || [], hw = c && hwOf(mac(c, 0));
  const h = c && L.find(q => q.host && same(q.host, f.ip, f.mask) && xcL(x, 'ip dhcp pool ' + q.name).some(l => { const v = l.match(/^(hardware-address|client-identifier) (\S+)/); return v && (v[1][0] == 'h' ? hwOf(v[2]) == hw : hwOf(v[2]) == '01' + hw || hwOf(v[2]) == hw) }));
  const n = L.find(q => q.net && same(q.net, f.ip, q.mask));
  return h ? { net: h.host, mask: h.hmask || f.mask, gw: h.gw || n?.gw, dns: h.dns || n?.dns, host: h.host } : n
}
const cfgPools = d => (d.pools || []).flatMap(q => ['ip dhcp pool ' + q.name, ...[q.net && ' network ' + q.net + ' ' + q.mask, q.host && ' host ' + q.host + ' ' + (q.hmask || ''), q.gw && ' default-router ' + q.gw, q.dns && ' dns-server ' + q.dns].filter(Boolean)])
  .concat(d.t == 'sw' ? (d.excl || []).map(x => 'ip dhcp excluded-address ' + x.a + (x.a == x.b ? '' : ' ' + x.b)) : []);
CX.pool = X => {
  const { d, m, w, no, ok, say } = X;
  let i = (d.pools || []).findIndex(q => q.name == w[3]);
  if (no) { if (i < 0) return say('%DHCP pool ' + w[3] + ' does not exist'), true; snap(); d.pools.splice(i, 1); xcDrop(d, 'ip dhcp pool ' + w[3]); return ok() }
  snap(); d.pools = d.pools || [];
  if (i < 0) i = d.pools.push({ name: w[3] }) - 1;
  ['range', 's', 'svi', 'lo', 'proto', 'x'].forEach(k => delete m[k]);
  m.m = 'd'; m.pool = i;
  return ok()
};
CX.excl = ({ d, w, no, ok }) => { const a = w[3], b = w[4] || a; snap(); d.excl = (d.excl || []).filter(x => !(x.a == a && x.b == b)); if (!no) d.excl.push({ a, b }); return ok() };
const dPool = X => X.d.pools[X.m.pool];
CX.dNet = X => {
  const q = dPool(X), { w, no, ok, bad } = X;
  if (no) { snap(); delete q.net; delete q.mask; return ok() }
  if (w.length < 2) return X.say('% Incomplete command.'), true;
  const b = num(w[1]) >>> 24, r = (w[2] || '').match(/^\/(\d+)$/), n = r ? +r[1] : null,
    mask = n != null && n <= 32 ? [24, 16, 8, 0].map(s => (n ? (4294967295 << (32 - n)) >>> 0 : 0) >>> s & 255).join('.') : w[2] || (b < 128 ? '255.0.0.0' : b < 192 ? '255.255.0.0' : '255.255.255.0');
  if (num(mask) == null) return bad(2);
  snap(); q.net = netOf(w[1], mask); q.mask = mask; delete q.host;
  return ok()
};
const dSet = f => X => { snap(); const q = dPool(X), p = 'ip dhcp pool ' + q.name; xcDel(X.d, p, X.w[0]); if (X.no) delete q[f]; else { if (X.w.length < 2) return X.say('% Incomplete command.'), true; q[f] = X.w[1]; if (X.w.length > 2) xcAdd(X.d, p, X.line, X.w[0]) } return X.ok() };
CX.dGw = dSet('gw'); CX.dDns = dSet('dns');
CX.dHost = X => { const q = dPool(X), { w, no } = X; snap(); if (no) { delete q.host; delete q.hmask } else { const r = (w[2] || '').match(/^\/(\d+)$/); q.host = w[1]; q.hmask = r ? [24, 16, 8, 0].map(s => (4294967295 << (32 - +r[1])) >>> 0 >>> s & 255).join('.') : w[2] || '255.255.255.0'; delete q.net } return X.ok() };

/* ---------- lines ---------- */
const cLine = X => X.d.lines[X.m.line] = X.d.lines[X.m.line] || {};
CX.lpw = X => { const l = cLine(X); snap(); if (X.no) delete l.password; else l.password = X.w.at(-1); return X.ok() };
CX.lNo = X => { if (!X.no) return X.go(X.c) || true; const l = cLine(X), k = X.w[0]; snap(); if (k == 'login') { delete l.login; xcDel(X.d, 'line ' + X.m.line, 'login authentication') } else if (k == 'transport') l.transport = undefined; else delete l.priv; return X.ok() };
CX.trOne = X => { if (!X.no) return X.go(X.c) || true; snap(); delete cLine(X).transport; return X.ok() };
CX.trIn = X => { snap(); const l = cLine(X); if (X.no) delete l.transport; else l.transport = X.w[2] == 'ssh' ? 'ssh telnet' : 'telnet ssh'; return X.ok() };
CX.execT = X => { if (!X.no && X.w.length == 2) X.line += ' 0' };

/* ---------- switches ---------- */
CX.vlans = X => {
  const { d, w, no, m, ok, say } = X;
  if (/^\d+$/.test(w[1])) { if (no) xcDrop(d, 'vlan ' + w[1]); X.go(X.c); return true }
  const L = parseVl(w[1]);
  if (no) { L.forEach(v => X.next(d, 'no vlan ' + v, m, say)); return true }
  snap(); L.forEach(v => vlanMake(d, v));
  ['range', 's', 'svi', 'lo', 'x'].forEach(k => delete m[k]);
  m.m = 'v'; m.vl = L.at(-1);
  return ok()
};
CX.vname = X => { const { d, m, w, no } = X; if (!no) { X.go(X.c); return true } snap(); vlanMake(d, m.vl, 'VLAN' + String(m.vl).padStart(4, '0')); return X.ok() };
CX.vshut = X => {};
CX.vstate = X => { if (!X.no && X.w[1] == 'active') { snap(); xcDel(X.d, 'vlan ' + X.m.vl, 'state'); return X.ok() } };
CX.stpV = X => { if (X.w[1] == 'extend') return true; if (X.no) X.go(X.c) };
CX.stpEdge = X => { const s = X.w.slice(2).join(' '), k = { 'edge default': 'pfDef', 'edge bpduguard default': 'bgDef' }[s]; if (!k) return; snap(); if (X.no) delete X.d[k]; else X.d[k] = true; return X.ok() };
CX.mstP = X => { const { w } = X; if (X.no) return; if (w[3] == 'priority' && +w[4] % 4096) return X.say('% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440'), true; if (w[3] == 'root') X.line = 'spanning-tree mst ' + w[2] + ' priority ' + (w[4] == 'primary' ? 24576 : 28672) };
CX.mstShow = X => { X.say(mstText(X.d, X.w[1] == 'pending' ? 'Pending MST configuration' : 'Current MST configuration')); return true };
CX.vtpP = X => { snap(); if (X.no) { if (X.d.vtp) delete X.d.vtp.prune } else (X.d.vtp = X.d.vtp || {}).prune = true; X.say('Pruning switched ' + (X.no ? 'off' : 'on')); return X.ok() };
/* SPAN: several sources, one destination */
CX.span = X => { const { d, w, no } = X, L = xcL(d, ''); if (!no && w[3] == 'source') { X.line = w.join(' ').replace(/ both$/, ''); snap(); xcAdd(d, '', X.line, X.line); return X.ok() } };
CX.spanNo = X => { if (!X.no) return X.say('% Incomplete command.'), true };
CX.sdm = X => { if (X.no) return; X.say('Changes to the running SDM preferences have been stored, but cannot take effect until the next reload.\nUse \'show sdm prefer\' to see what SDM preference is currently active.') };
CX.sysMtu = X => { if (!X.no) X.say('Changes to the system MTU will not take effect until the next reload is done') };
CX.gwNo = X => { if (!X.no) return X.say('% Incomplete command.'), true; snap(); delete X.d.gw; return X.ok() };
CX.stack = X => { if (X.w[2] == 'renumber') X.say('WARNING: Changing the switch number may result in a configuration change for that switch.\nThe interface configuration associated with the old switch number will remain as a provisioned configuration.\nNew Switch Number will be effective after next reboot.') };
const cSw = X => { snap(); const d = X.d; d.sw = d.sw || {}; return (X.m.range || [X.m.p]).map(p => d.sw[p] = d.sw[p] || {}) };
CX.swNo = X => { if (!X.no) return X.say('% Incomplete command.'), true; cSw(X).forEach(c => { delete c.mode; delete c.dtp }); return X.ok() };
CX.nonego = X => { const bad = cSwPorts(X).some(p => X.d.sw?.[p]?.dtp || !X.d.sw?.[p]?.mode); if (!X.no && bad) return X.say('Command rejected: Conflict between \'nonegotiate\' and \'dynamic\' status on this interface: ' + shP(X.d, X.m.p)), true; cSw(X).forEach(c => { if (X.no) delete c.nonego; else c.nonego = true }); cPaths(X.d, X.m).forEach(p => { xcDel(X.d, p, X.line); if (!X.no) xcAdd(X.d, p, X.line, X.line) }); return X.ok() };
const cSwPorts = X => X.m.range || [X.m.p];
CX.encap = X => { if (X.w[3] == 'isl' && X.d.model != '3560') return X.bad(3); if (!isL3m(X.d)) return cIfErr(X, 'רמז: 2960 תומך רק ב-802.1Q, לכן אין בו את הפקודה הזאת (ב-3650 היא קיימת).') };
CX.swHost = X => { X.say('switchport mode will be set to access\nspanning-tree portfast will be enabled\nchannel group will be disabled'); cSw(X).forEach(c => { c.mode = 'access'; delete c.dtp; c.pf = true; delete c.ch }); return X.ok() };
CX.psMax = X => { if (X.no) { cSw(X).forEach(c => { if (c.ps) c.ps.max = 1 }); return X.ok() } if (X.w.length == 4) return X.go(X.c) || true };
/* a fixed secure address: only this MAC (and the learned ones up to the maximum) may use the port */
CX.psMac = X => { const a = X.w.find(x => CTYPES.MAC[0](x)).toLowerCase(), no = X.no; let rej; cSw(X).forEach(c => { if (c.mode != 'access' && c.mode != 'trunk') { rej = true; return } }); if (rej && !no) return X.say('Command rejected: ' + ifLong(X.d, X.m.p) + ' is a dynamic port.'), true;
  if (!no) { const f = X.m.range || [X.m.p], p = f.find(p => { const fx = psFixed(X.d, p), all = [...fx, ...psLearned(X.d, p)]; return !all.includes(a) && all.length >= (X.d.sw[p].ps?.max || 1) }); if (p != null) return X.say('Total secure mac-addresses on interface ' + ifLong(X.d, p) + ' has reached maximum limit.\nרמז: מגדילים את הכמות עם switchport port-security maximum, או מוחקים כתובת קודמת'), true }
  if (X.w.includes('sticky')) cSw(X).forEach(c => c.sticky = true) };
CX.psNo = X => { if (!X.no) return X.go(X.c) || true; const k = X.w[2]; cSw(X).forEach(c => { if (!k) delete c.ps; else if (c.ps) delete c.ps.viol }); return X.ok() };
CX.stpPf = X => { const off = X.w[2] == 'disable'; if (X.w[2] == 'network') return; if (!X.no && !off) X.next(X.d, 'spanning-tree portfast', X.m, X.say); else cSw(X).forEach(c => delete c.pf); if (off) return; return X.ok() };
CX.chNo = X => { if (!X.no) return X.say('% Incomplete command.'), true; cSw(X).forEach(c => delete c.ch); return X.ok() };
CX.snRate = X => { if (!X.no) return X.go(X.c) || true; cSw(X).forEach(c => delete c.srate); return X.ok() };
CX.stormNo = X => { if (!X.no) return X.go(X.c) || true; cSw(X).forEach(c => { if (c.storm) delete c.storm[X.w[1] == 'action' ? 'action' : X.w[1]] }); return X.ok() };
CX.udld = X => { if (X.no) { cSw(X).forEach(c => delete c.udld); return } if (X.w.length == 2) return X.go(X.c) || true };
CX.ripVer = X => { const c = X.d.rip, v = X.w[1]; snap(); xcDel(X.d, 'router rip', 'version'); if (X.no) c.ver = 1; else { if (!/^[12]$/.test(v || '')) return X.say('% Incomplete command.'), true; c.ver = +v; if (v == 1) xcAdd(X.d, 'router rip', 'version 1', 'version') } return X.ok() };
CX.eigRid = X => { if (!X.no) return X.go(X.c) || true; snap(); delete X.d.eigrp.rid; return X.ok() };
CX.eigAuto = X => { snap(); X.d.eigrp.auto = !X.no; const p = 'router eigrp ' + X.d.eigrp.as; xcDel(X.d, p, 'auto-summary'); if (!X.no) xcAdd(X.d, p, 'auto-summary', 'auto-summary'); return X.ok() };
/* redistribute: the older layer does the work, the full line (with the metric) is what the config shows */
CX.redist = X => { X.go(X.c); const p = cPaths(X.d, X.m)[0], k = 'redistribute ' + X.w[1]; xcDel(X.d, p, k); if (!X.no && X.w.length > 2) xcAdd(X.d, p, X.line, k); return X.ok() };

/* blocks of things that are deleted by the older layers */
function cmdTableDrop(d, c, m, say, next) {
  let r;
  if ((d.t == 'rt' || d.t == 'sw') && m.m == 'c' && (r = c.match(/^no (router (?:rip|eigrp \d+)|ip dhcp pool \S+|ipv6 router ospf \d+)$/i))) xcDrop(d, r[1].toLowerCase().startsWith('ip dhcp') ? 'ip dhcp pool ' + r[1].split(' ')[3] : r[1].toLowerCase());
  return next(d, c, m, say)
}
/* the parts of the config that are kept in their own fields */
function cfgCcnaMore(d, next) {
  if (d.t != 'rt' && d.t != 'sw') return next(d);
  let L = next(d).split('\n');
  const sec = (h, o) => (o?.sec || []).length && blockEdit(L, h, b => { const i = b.findIndex(l => /^ ip address /.test(l)) + 1; return b.slice(0, i).concat(o.sec.map(s => ' ip address ' + s.ip + ' ' + s.mask + ' secondary'), b.slice(i)) });
  d.if.forEach((f, p) => f && sec('interface ' + pname(d, p), f));
  (d.sub || []).forEach(s => sec('interface ' + pname(d, s.p) + '.' + (s.n ?? s.v), s));
  for (const v in d.svi || {}) sec('interface Vlan' + v, d.svi[v]);
  for (const n in d.lo || {}) sec('interface ' + loName(n), d.lo[n]);
  const ph = /^\d+(in|out)$/, N = aclNm(d);
  for (const k in d.acg || {}) if (d.t == 'sw' || !ph.test(k)) blockAdd(L, 'interface ' + keyNm(d, k.replace(/(in|out)$/, '')), [' ip access-group ' + (N[d.acg[k]] || d.acg[k]) + ' ' + k.match(/(in|out)$/)[0]], /^(router |ip |access-list|line )/);
  for (const k in d.v6f || {}) blockAdd(L, 'interface ' + keyNm(d, k.replace(/(in|out)$/, '')), [' ipv6 traffic-filter ' + d.v6f[k] + ' ' + k.match(/(in|out)$/)[0]], /^(router |ip |access-list|line )/);
  for (const k in d.v6x || {}) if (d.t == 'sw' || !/^\d+$/.test(k)) { const x = d.v6x[k]; blockAdd(L, 'interface ' + keyNm(d, k), [x.ll && ' ipv6 address ' + x.ll + ' link-local', x.en && ' ipv6 enable', x.auto && ' ipv6 address autoconfig'].filter(Boolean), /^(router |ip |access-list|line )/) }
  const end = L.findIndex(l => /^line /.test(l)), add = [];
  (d.pf || []).forEach(w => add.push('ip nat inside source static ' + w.proto + ' ' + w.local + ' ' + w.lp + ' ' + (w.gif != null ? 'interface ' + pname(d, w.gif) : w.global) + ' ' + w.gp));
  for (const n in d.acl6 || {}) add.push('ipv6 access-list ' + n, ...d.acl6[n].map(r => ' ' + r.act + ' ' + r.text));
  L.splice(end < 0 ? L.length : end, 0, ...add);
  return cfgPo(d, L).join('\n')
}
/* alias exec / configure: the word becomes the command */
function runAlias(d, line, next) {
  const m = modes[d.id], w = line.trim().split(/\s+/);
  if (m && !m.ask && !m.rs && !m.rem && !m.xp && w[0] && d.xc) {
    const k = m.m == '>' || m.m == '#' ? 'exec' : m.m == 'i' ? 'interface' : 'configure', a = xcHas(d, '', 'alias ' + k + ' ' + w[0]);
    if (a) return next(d, [a.split(' ').slice(3).join(' '), ...w.slice(1)].join(' '))
  }
  /* on the 3650 the ports of a real switch are g1/0/N: the same port here is f0/N */
  if (d.model == '3650') line = line.replace(/\b(?:gigabitethernet|gig|gi|g)\s*1\/0\/(\d+)/gi, 'f0/$1');
  line = line.replace(/^(\s*)(?:teln|telne)(?=\s)/i, '$1telnet');
  if (/^\s*(enable|disable)\s+\d+\s*$/i.test(line) && m && !m.ask) line = line.trim().split(/\s/)[0];
  if (/^\s*do\s+reload\s*$/i.test(line) && m && m.m != '>' && m.m != '#') { modes[d.id] = { m: '#', p: 0 }; line = 'reload' }
  /* ssh options in any order: ssh -v 2 -l admin 10.0.0.1 */
  if (/^\s*ssh\s/i.test(line)) line = line.replace(/\s-(v\s+[12]|c\s+\S+|m\s+\S+|p\s+\d+)(?=\s)/gi, '');
  return next(d, line)
}

/* found by the second check of the course topics (tests/ccna_topics.py) */
Object.assign(CMODE, { bgpaf: 'config-router-af', isis: 'config-router', ipsecp: 'ipsec-profile', ik2p: 'config-ikev2-proposal', ik2pol: 'config-ikev2-policy', ik2key: 'config-ikev2-keyring', ik2prof: 'config-ikev2-profile', edn: 'config-ephone-dn', eph: 'config-ephone', rag: 'config-nd-raguard', dtrk: 'config-device-tracking', vconf: 'config-vlan-config', npol: 'config-network-policy' });
cTable(`
@c A
enable secret level! <1-15> [{0|5|8|9}] WORD
enable secret 0 WORD => enSec0
exception {crashinfo|dump|core-file} [LINE]
scheduler {allocate <3000-60000> <1000-8000>|interval <100-65535>}
{netconf-yang|restconf}
~vstack
macro name WORD
cns {id|config|trusted-server} LINE
^setup express
ipv6 host WORD! X:X::X
ipv6 nd raguard policy WORD > rag
@x:rag A
device-role {host|router}
trusted-port
@c R
router isis [WORD] > isis
ipv6 general-prefix WORD! X:X::X/P
ip dhcp relay information {option|trust-all|check}
ip dhcp use {class|vrf connected}
ip access-list logging {interval|hash-generation}! [<0-2147483647>]
ip access-list log-update threshold! <0-2147483647>
crypto ipsec profile WORD > ipsecp
crypto ikev2 proposal WORD > ik2p
crypto ikev2 policy WORD > ik2pol
crypto ikev2 keyring WORD > ik2key
crypto ikev2 profile WORD > ik2prof
vpdn enable
ephone-dn <1-500> [dual-line] > edn
ephone <1-500> > eph
frame-relay switching
bridge irb
@x:isis R
net! WORD
is-type! {level-1|level-1-2|level-2-only}
metric-style! {wide|narrow}
passive-interface {default|IF}
@x:ipsecp R
set {transform-set|pfs|ikev2-profile|security-association}! LINE
description! LINE
@x:ik2p R
{encryption|integrity|group|prf}! LINE
@x:ik2pol R
proposal WORD
match {address|fvrf} LINE
@x:ik2key R
peer WORD
address! A.B.C.D [A.B.C.D]
pre-shared-key [{local|remote}] WORD
@x:ik2prof R
match identity remote LINE
identity local LINE
authentication {local|remote} pre-share
keyring local WORD
@x:edn R
{number|name|label|description}! LINE
call-forward {busy|noan|all}! LINE
@x:eph R
mac-address! MAC
{type|button|username|codec}! LINE
@x:cmapx R
description! LINE
@x:bgp L
address-family {ipv4|ipv6} [{unicast|multicast|vrf WORD}] > bgpaf
@x:bgpaf L
~synchronization
neighbor WORD {remote-as! <1-4294967295>|update-source! IF|next-hop-self|description! LINE|shutdown|password! LINE|route-map WORD {in|out}|prefix-list WORD {in|out}|ebgp-multihop! [<1-255>]|soft-reconfiguration inbound|peer-group WORD|timers! LINE|default-originate|send-community|weight! <0-65535>|activate}
network A.B.C.D [mask A.B.C.D]
aggregate-address A.B.C.D A.B.C.D [summary-only]
redistribute {connected|static|rip|ospf <1-65535>|eigrp <1-65535>} [LINE]
~auto-summary
maximum-paths! <1-32>
distance bgp! LINE
network X:X::X/P
exit-address-family => afExit
@x:sla L
dns WORD name-server A.B.C.D > slae
@i R
ip igmp {join-group|static-group} A.B.C.D
channel-group! <1-64>
tx-ring-limit! <1-32767>
ip accounting [{output-packets|access-violations|precedence LINE}]
ntp {broadcast|broadcast client|disable}
bfd interval! <50-999> min_rx <50-999> multiplier <3-50>
isis {circuit-type|metric|priority|hello-interval}! LINE
ip router isis [WORD]
@r:ospf L
area WORD filter-list prefix WORD {in|out}
@r:eigrp L
traffic-share {balanced|min across-interfaces}
@r:rip L
output-delay! <8-50>
@l A
location! LINE
notify
@c S
spanning-tree logging
define interface-range WORD! LINE
device-tracking policy WORD > dtrk
device-tracking {tracking|upgrade-cli}
vlan configuration <1-4094> > vconf
network-policy profile <1-4294967295> > npol
link state track! <1-2>
@x:dtrk S
{tracking enable|trusted-port|security-level guard|limit address-count <1-32000>}
@x:vconf S
{ip igmp snooping|device-tracking|ipv6 nd raguard} [LINE]
@x:npol S
voice vlan! LINE
@x:mst S
abort => mstAbort
@i S
channel-group <1-48> mode {desirable|auto} non-silent => chSil
lldp med-tlv-select {inventory-management|location|network-policy|power-management}
ipv6 nd raguard [attach-policy WORD]
device-tracking [attach-policy WORD]
macro {apply|trace|description} LINE
flowcontrol receive! {on|off|desired}
snmp trap mac-notification change {added|removed}
network-policy <1-4294967295>
switchport mode private-vlan! {host|promiscuous}
switchport private-vlan {host-association|mapping} LINE
switchport priority {default <0-7>|extend {cos <0-7>|trust}}
`);
CX.enSec0 = X => X.no ? 'enable secret' : 'enable secret ' + X.w[3];
CX.mstAbort = X => { delete X.m.x; X.m.m = 'c'; return true };
CX.chSil = X => X.no ? undefined : 'channel-group ' + X.w[1] + ' mode ' + X.w[3];

/* back to the default, and the words that may be shortened (vtp mode serv, span mode rapi) */
cTable(`
@c A
login block-for! [LINE] => noLB
@c S
.vtp mode {server|client|transparent|off}
vtp {mode|domain|password|version}! [WORD] => noVtp
spanning-tree mode! {pvst|rapid-pvst|mst} => noStpM
.spanning-tree vlan VLANS root {primary|secondary}
errdisable recovery interval! [<30-86400>] => noErrI
udld enable => noUdld
.errdisable recovery cause {all|arp-inspection|bpduguard|channel-misconfig|dhcp-rate-limit|dtp-flap|gbic-invalid|link-flap|loopback|mac-limit|pagp-flap|port-mode-failure|psecure-violation|security-violation|sfp-config-mismatch|storm-control|udld|vmps}
@r:rip L
distance! [<1-255>] => noDist
@r:eigrp L
distance eigrp! [<1-255>] [<1-255>] => noDist
distance! [<1-255>] => noDist
variance! [<1-128>] => noVar
`);
const xOrGo = f => X => { if (!X.no) return X.go(X.c) || true; snap(); f(X.d); return X.ok() };
CX.noLB = xOrGo(d => delete d.lblock);
CX.noVtp = X => { if (!X.no) return X.go(X.c) || true; snap(); const v = X.d.vtp || {}; delete v[{ mode: 'mode', domain: 'dom', password: 'pass', version: 'ver' }[X.w[1]]]; return X.ok() };
CX.noStpM = xOrGo(d => delete d.stpMode);
CX.noErrI = xOrGo(d => { if (d.errrec) delete d.errrec.int });
CX.noUdld = xOrGo(d => delete d.udld);
CX.noDist = X => { if (!X.no) return X.go(X.c) || true; snap(); delete (X.m.proto == 'rip' ? X.d.rip : X.d.eigrp).dist; return X.ok() };
CX.noVar = xOrGo(d => delete d.eigrp.var);
