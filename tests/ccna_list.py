# כל פקודות ה-CCNA לפי נושא. (מכשירים, פקודות הכנה, רשימה)
# R=2911  2=2960  3=3650. שורה שמתחילה ב-~ : לא אמורה לשנות את ה-running-config (no / ברירת מחדל)
SHOW_ALL = """show running-config
show running-config | include hostname
show running-config | section interface
show running-config | begin line
show running-config | exclude !
show running-config all
show startup-config
show version
show clock
show clock detail
show history
show users
show sessions
show privilege
show terminal
show aliases
show hosts
show flash
show flash:
dir
dir flash:
dir nvram:
show file systems
show boot
show inventory
show processes
show processes cpu
show processes cpu sorted
show processes cpu history
show processes memory
show memory
show memory statistics
show environment
show environment all
show tech-support
show reload
show banner motd
show interfaces
show interfaces g0/1
show interfaces description
show interfaces counters
show interfaces counters errors
show interfaces accounting
show interfaces stats
show interfaces summary
show ip interface
show ip interface brief
show ip interface brief | include up
show ip interface brief | exclude unassigned
show ip interface g0/1
show ipv6 interface
show ipv6 interface brief
show controllers g0/1
show arp
show ip arp
show cdp
show cdp neighbors
show cdp neighbors detail
show cdp interface
show cdp entry *
show cdp traffic
show lldp
show lldp neighbors
show lldp neighbors detail
show lldp interface
show lldp entry *
show lldp traffic
show logging
show ntp status
show ntp associations
show ntp associations detail
show ntp config
show snmp
show snmp community
show snmp user
show snmp group
show snmp view
show snmp host
show snmp location
show snmp contact
show line
show line vty 0
show line console 0
show ssh
show ip ssh
show crypto key mypubkey rsa
show access-lists
show access-lists 10
show ip access-lists
show ip access-lists 10
show ipv6 access-list
show aaa servers
show aaa sessions
show aaa method-lists all
show login
show login failures
show users all
show debugging
show protocols
show ip protocols
show ip http server status
show archive
show archive log config all
show sntp
show tcp brief
show tcp brief all
show ip sockets
show control-plane host open-ports
show radius statistics
show tacacs
show parser view
show key chain
show class-map
show policy-map
show policy-map interface g0/1
show management event
show call-home
show platform
show license udi
show license
show license all
show license usage"""

PRIV_ALL = """~enable
~configure terminal
~clock set 10:00:00 1 Jan 2026
~terminal length 0
~terminal width 100
~terminal monitor
~terminal no monitor
~terminal history size 50
~terminal history
~copy running-config startup-config
~copy running-config tftp:
~copy running-config flash:
~copy startup-config running-config
~copy tftp: running-config
~copy tftp: flash:
~copy tftp flash
~copy flash: tftp:
~copy ftp: flash:
~copy scp: flash:
~copy running-config tftp://192.168.1.5/r1.cfg
~write
~write memory
~write erase
~write terminal
~erase startup-config
~erase nvram:
~delete flash:vlan.dat
~delete vlan.dat
~more flash:config.text
~verify flash:c2900.bin
~verify /md5 flash:c2900.bin
~archive config
~configure replace flash:backup.cfg
~reload
~reload in 5
~reload cancel
~setup
~ping 192.168.1.1
~ping 192.168.1.1 repeat 10
~ping 192.168.1.1 source g0/0
~ping 192.168.1.1 size 1500 df-bit
~ping 192.168.1.1 repeat 3 size 100 timeout 1
~ping ip 192.168.1.1
~ping ipv6 2001:db8::1
~traceroute 192.168.1.1
~traceroute 192.168.1.1 source g0/0
~traceroute ipv6 2001:db8::1
~telnet 192.168.1.1
~telnet 192.168.1.1 80
~ssh -l admin 192.168.1.1
~ssh -v 2 -l admin 192.168.1.1
~disconnect 1
~disconnect
~resume 1
~clear line vty 0
~clear line 2
~clear arp-cache
~clear arp
~clear counters
~clear counters g0/1
~clear logging
~clear cdp table
~clear cdp counters
~clear lldp table
~clear lldp counters
~clear access-list counters
~clear ip access-list counters
~clear access-list counters 10
~clear host *
~debug ip icmp
~debug ip packet
~debug arp
~debug cdp packets
~debug aaa authentication
~debug ntp events
~undebug all
~undebug ip icmp
~no debug ip icmp
~no debug all
~disable
~exit
~logout
~send *
~lock
~test aaa group radius admin pass legacy
~login"""

CONF_ALL = """hostname LAB1
~no hostname
banner motd #Hello#
banner login #Login#
banner exec #Exec#
~no banner motd
enable secret cisco
enable password cisco
enable secret 5 $1$abcd$abcdefghijklmnopqrstu0
enable algorithm-type sha256 secret cisco123
enable algorithm-type scrypt secret cisco123
~no enable secret
~no enable password
service password-encryption
~no service password-encryption
service timestamps log datetime msec
service timestamps debug datetime msec
service timestamps log datetime msec localtime show-timezone
~no service timestamps log datetime msec
service sequence-numbers
~no service pad
~no service config
username admin secret cisco
username admin password cisco
username admin privilege 15 secret cisco
username admin privilege 15
username admin algorithm-type scrypt secret cisco
~no username admin
ip domain-name lab.local
ip domain name lab.local
~no ip domain-lookup
~no ip domain lookup
ip name-server 8.8.8.8
ip name-server 8.8.8.8 1.1.1.1
~no ip name-server 8.8.8.8
ip host SRV 192.168.1.5
~no ip host SRV
crypto key generate rsa
crypto key generate rsa modulus 2048
crypto key generate rsa general-keys modulus 2048
~crypto key zeroize rsa
ip ssh version 2
~no ip ssh version
ip ssh time-out 60
ip ssh authentication-retries 2
ip ssh source-interface g0/1
login block-for 120 attempts 3 within 60
login delay 5
login quiet-mode access-class 10
login on-failure log
login on-success log
login on-failure log every 3
security passwords min-length 8
line console 0
line con 0
line vty 0 4
line vty 5 15
line vty 0 15
clock timezone IST 2
clock summer-time IDT recurring
clock summer-time IDT recurring last Fri Mar 2:00 last Sun Oct 2:00
~no clock timezone
ntp server 192.168.1.5
ntp server 192.168.1.5 prefer
ntp server 192.168.1.5 key 1
~no ntp server 192.168.1.5
ntp master
ntp master 3
~no ntp master
ntp source loopback 0
ntp source g0/1
ntp authenticate
ntp authentication-key 1 md5 NTPKEY
ntp trusted-key 1
ntp peer 10.0.0.2
ntp update-calendar
logging 192.168.1.5
logging host 192.168.1.5
~no logging host 192.168.1.5
logging trap 4
logging trap warnings
logging trap informational
logging trap debugging
logging buffered
logging buffered 16384
logging buffered 16384 informational
logging buffered warnings
logging console
logging console warnings
~no logging console
logging monitor
logging monitor warnings
logging facility local5
logging source-interface g0/1
logging on
~no logging on
snmp-server community public ro
snmp-server community private rw
snmp-server community public ro 10
~no snmp-server community public
snmp-server location Lab
snmp-server contact Admin
snmp-server enable traps
snmp-server enable traps config
snmp-server enable traps snmp linkdown linkup
snmp-server host 192.168.1.5 public
snmp-server host 192.168.1.5 version 2c public
snmp-server host 192.168.1.5 traps version 2c public
snmp-server host 192.168.1.5 version 3 priv USER
snmp-server view V1 iso included
snmp-server group G1 v3 priv
snmp-server group G1 v3 priv read V1
snmp-server group G1 v3 auth
snmp-server user USER G1 v3 auth sha AuthPass priv aes 128 PrivPass
snmp-server trap-source g0/1
snmp-server chassis-id R1
snmp-server ifindex persist
cdp run
~no cdp run
cdp timer 30
cdp holdtime 120
cdp advertise-v2
lldp run
~no lldp run
lldp timer 20
lldp holdtime 90
lldp reinit 3
aaa new-model
aaa authentication login default local
aaa authentication login default group radius local
aaa authentication login default group tacacs+ local
aaa authentication login CONSOLE local
aaa authentication login default group radius local enable none
aaa authentication enable default group tacacs+ enable
aaa authentication dot1x default group radius
aaa authorization exec default local
aaa authorization exec default group tacacs+ local
aaa authorization commands 15 default group tacacs+ local
aaa authorization network default group radius
aaa authorization console
aaa accounting exec default start-stop group tacacs+
aaa accounting commands 15 default start-stop group tacacs+
aaa accounting network default start-stop group radius
aaa group server radius RADS
aaa group server tacacs+ TACS
aaa local authentication attempts max-fail 3
radius server RAD1
tacacs server TAC1
radius-server host 192.168.1.5 key cisco
radius-server host 192.168.1.5 auth-port 1812 acct-port 1813 key cisco
radius-server key cisco
tacacs-server host 192.168.1.5 key cisco
tacacs-server host 192.168.1.5
tacacs-server key cisco
ip radius source-interface g0/1
ip tacacs source-interface g0/1
ip http server
~no ip http server
ip http secure-server
~no ip http secure-server
ip http authentication local
ip http access-class 10
ip ftp username u
ip ftp password p
ip ftp source-interface g0/1
ip tftp source-interface g0/1
ip scp server enable
boot system flash:image.bin
boot system tftp image.bin 192.168.1.5
config-register 0x2102
config-register 0x2142
~no boot system
alias exec sib show ip interface brief
~no alias exec sib
archive
privilege exec level 5 show running-config
parser view ADMIN
access-list 10 permit 192.168.1.0 0.0.0.255
access-list 10 permit host 192.168.1.1
access-list 10 permit 192.168.1.1
access-list 10 deny any
access-list 10 permit any log
access-list 10 remark LAN users
access-list 1300 permit any
~no access-list 10
access-list 100 permit ip any any
access-list 100 permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.5 eq 80
access-list 100 permit tcp any any eq www
access-list 100 permit tcp any any eq 443
access-list 100 permit tcp any any eq telnet
access-list 100 permit tcp any any eq 22
access-list 100 permit tcp any any range 20 21
access-list 100 permit tcp any any gt 1023
access-list 100 permit tcp any any lt 1024
access-list 100 permit tcp any any neq 23
access-list 100 permit tcp any gt 1023 host 10.0.0.5 eq smtp
access-list 100 permit tcp any any established
access-list 100 permit udp any any eq domain
access-list 100 permit udp any any eq 53
access-list 100 permit udp any any eq tftp
access-list 100 permit udp any eq bootpc any eq bootps
access-list 100 permit udp any any eq snmp
access-list 100 permit udp any any eq ntp
access-list 100 permit udp any any eq syslog
access-list 100 permit icmp any any
access-list 100 permit icmp any any echo
access-list 100 permit icmp any any echo-reply
access-list 100 permit icmp any any unreachable
access-list 100 permit icmp any any time-exceeded
access-list 100 deny ip any any log
access-list 100 deny tcp any any eq ftp log-input
access-list 100 permit ospf any any
access-list 100 permit eigrp any any
access-list 100 permit gre any any
access-list 100 permit esp any any
access-list 100 permit ahp any any
access-list 100 permit 88 any any
access-list 100 remark web
access-list 2000 permit ip any any
ip access-list standard 20
ip access-list standard LAN
ip access-list extended WEB
ip access-list extended 101
ip access-list resequence WEB 10 10
~no ip access-list standard LAN
interface range g0/1 - 2
interface g0/1
interface GigabitEthernet 0/1
default interface g0/1
event manager applet A1
vlan 10
ip default-gateway 192.168.1.254
ip options drop
~no ip source-route
~no ip bootp server
~no ip finger
~no service tcp-small-servers
~no service udp-small-servers
service tcp-keepalives-in
service tcp-keepalives-out
key chain KC1
class-map match-any VOICE
class-map match-all WEB
class-map VIDEO
policy-map POL1
~do show ip interface brief
~do show running-config
~do ping 192.168.1.1
~do write
~do copy running-config startup-config
~exit
~end"""

SHOW_R = """show ip route
show ip route 192.168.1.0
show ip route 192.168.1.1
show ip route 192.168.1.0 255.255.255.0
show ip route connected
show ip route static
show ip route ospf
show ip route rip
show ip route eigrp
show ip route summary
show ip route | begin Gateway
show ip route vrf RED
show ip cef
show ip cef 192.168.1.0
show ip cef detail
show adjacency
show adjacency detail
show ipv6 route
show ipv6 route connected
show ipv6 route static
show ipv6 route ospf
show ipv6 route 2001:db8::/64
show ipv6 neighbors
show ipv6 protocols
show ipv6 traffic
show ipv6 ospf
show ipv6 ospf neighbor
show ipv6 ospf interface
show ipv6 ospf interface brief
show ipv6 ospf database
show ipv6 dhcp pool
show ipv6 dhcp binding
show ipv6 dhcp interface
show ipv6 static
show ipv6 access-list
show ipv6 cef
show ip rip database
show ip eigrp neighbors
show ip eigrp neighbors detail
show ip eigrp topology
show ip eigrp topology all-links
show ip eigrp interfaces
show ip eigrp interfaces detail
show ip eigrp traffic
show ip ospf
show ip ospf neighbor
show ip ospf neighbor detail
show ip ospf interface
show ip ospf interface brief
show ip ospf database
show ip bgp
show ip bgp summary
show ip dhcp binding
show ip dhcp pool
show ip dhcp conflict
show ip dhcp server statistics
show ip dhcp relay information trusted-sources
show dhcp lease
show dhcp server
show ip nat translations
show ip nat translations verbose
show ip nat statistics
show standby
show standby brief
show standby g0/1
show standby neighbors
show vrrp
show vrrp brief
show glbp
show glbp brief
show ip traffic
show ip nbar protocol-discovery
show ip flow export
show ip cache flow
show flow monitor
show ip sla statistics
show ip sla summary
show ip sla configuration
show track
show track brief
show vrf
show ip vrf
show route-map
show ip prefix-list
show ip policy
show vlans
show interfaces trunk
show interfaces tunnel 0
show ppp all
show frame-relay map
show crypto isakmp sa
show crypto ipsec sa
show crypto map
show crypto isakmp policy
show diag
show hardware
show queueing"""

PRIV_R = """~clear ip route *
~clear ip nat translation *
~clear ip nat statistics
~clear ip dhcp binding *
~clear ip dhcp conflict *
~clear ip dhcp server statistics
~clear ip ospf process
~clear ip eigrp neighbors
~clear ip rip database
~clear ipv6 neighbors
~clear ipv6 ospf process
~clear ipv6 dhcp binding *
~clear ip traffic
~debug ip ospf adj
~debug ip ospf events
~debug ip ospf hello
~debug ip rip
~debug eigrp packets
~debug ip nat
~debug ip nat detailed
~debug ip dhcp server events
~debug ip dhcp server packet
~debug standby
~debug ip routing
~debug ipv6 nd
~debug ppp negotiation
~debug ppp authentication
~release dhcp g0/1
~renew dhcp g0/1
~license boot module c2900 technology-package securityk9
~license install flash:x.lic"""

CONF_R = """ip route 10.5.0.0 255.255.0.0 10.0.0.2
ip route 10.5.0.0 255.255.0.0 g0/0
ip route 10.5.0.0 255.255.0.0 g0/0 10.0.0.2
ip route 10.5.0.0 255.255.0.0 10.0.0.2 200
ip route 0.0.0.0 0.0.0.0 10.0.0.2
ip route 10.5.0.0 255.255.0.0 null0
ip route 10.5.0.0 255.255.0.0 10.0.0.2 name TO-HQ
ip route 10.5.0.0 255.255.0.0 10.0.0.2 permanent
ip route 10.5.0.0 255.255.0.0 10.0.0.2 track 1
ip route 10.5.0.0 255.255.0.0 10.0.0.2 200 track 1
ip default-network 10.0.0.0
~no ip route 10.5.0.0 255.255.0.0 10.0.0.2
~no ip route 0.0.0.0 0.0.0.0
~ip routing
~no ip routing
~ip cef
~no ip cef
ipv6 unicast-routing
ipv6 cef
ipv6 route 2001:db8:5::/64 2001:db8::2
ipv6 route ::/0 2001:db8::2
ipv6 route 2001:db8:5::/64 g0/0
ipv6 route 2001:db8:5::/64 g0/0 fe80::2
ipv6 route 2001:db8:5::/64 2001:db8::2 200
ipv6 access-list V6ACL
ipv6 dhcp pool V6POOL
ipv6 router ospf 1
ipv6 router rip R6
ipv6 router eigrp 1
ip dhcp pool LAN
~no ip dhcp pool LAN
ip dhcp excluded-address 192.168.1.250 192.168.1.254
ip dhcp excluded-address 192.168.1.1
ip dhcp ping packets 3
ip dhcp conflict logging
~service dhcp
~no service dhcp
ip nat inside source static 192.168.1.5 10.0.0.5
ip nat inside source static tcp 192.168.1.5 80 10.0.0.1 80
ip nat inside source static tcp 192.168.1.5 80 interface g0/0 8080
ip nat inside source static network 192.168.1.0 10.9.0.0 /24
ip nat pool P1 10.0.0.10 10.0.0.20 netmask 255.255.255.0
ip nat pool P1 10.0.0.10 10.0.0.20 prefix-length 24
ip nat inside source list 10 pool P1
ip nat inside source list 10 pool P1 overload
ip nat inside source list 10 interface g0/0 overload
ip nat inside source list LAN interface g0/0 overload
ip nat outside source static 8.8.8.8 10.0.0.8
ip nat translation timeout 120
ip nat translation max-entries 100
~no ip nat inside source static 192.168.1.5 10.0.0.5
router rip
router ospf 1
router eigrp 100
router eigrp NAMED
router bgp 65001
~no router rip
~no router eigrp 100
interface g0/0.10
interface loopback 0
interface tunnel 0
interface null 0
interface dialer 1
interface vlan 1
interface port-channel 1
~no interface g0/0.10
~no interface loopback 0
ip sla 1
ip sla schedule 1 life forever start-time now
track 1 ip sla 1 reachability
track 1 interface g0/0 line-protocol
ip vrf RED
vrf definition RED
ip prefix-list PL seq 5 permit 10.0.0.0/8 le 24
ip prefix-list PL permit 10.0.0.0/8
route-map RM permit 10
ip flow-export destination 192.168.1.5 2055
ip flow-export version 9
ip flow-export source g0/0
flow exporter E1
flow record R1
flow monitor M1
crypto isakmp policy 10
crypto isakmp key cisco address 10.0.0.2
crypto ipsec transform-set TS esp-aes esp-sha-hmac
crypto map CM 10 ipsec-isakmp
license boot module c2900 technology-package securityk9
ip multicast-routing
ip forward-protocol udp 69
voice-port 0/0/0
dial-peer voice 1 pots
telephony-service
zone security IN
class-map type inspect match-any CM1
ip inspect name FW tcp
ip local pool VPN 10.8.0.1 10.8.0.10"""

SHOW_S = """show vlan
show vlan brief
show vlan id 10
show vlan name default
show vlan summary
show vlan internal usage
show interfaces status
show interfaces f0/1 status
show interfaces status err-disabled
show interfaces trunk
show interfaces f0/1 trunk
show interfaces switchport
show interfaces f0/1 switchport
show interfaces f0/1
show interfaces fastEthernet 0/1
show interfaces vlan 1
show interfaces port-channel 1
show interfaces etherchannel
show interfaces capabilities
show mac address-table
show mac address-table dynamic
show mac address-table static
show mac address-table count
show mac address-table aging-time
show mac address-table interface f0/1
show mac address-table address aaaa.bbbb.cccc
show mac address-table vlan 1
show mac-address-table
show spanning-tree
show spanning-tree vlan 1
show spanning-tree vlan 1 detail
show spanning-tree summary
show spanning-tree summary totals
show spanning-tree detail
show spanning-tree root
show spanning-tree bridge
show spanning-tree active
show spanning-tree blockedports
show spanning-tree inconsistentports
show spanning-tree interface f0/1
show spanning-tree interface f0/1 detail
show spanning-tree interface f0/1 portfast
show spanning-tree mst
show spanning-tree mst configuration
show etherchannel
show etherchannel summary
show etherchannel port-channel
show etherchannel detail
show etherchannel 1 summary
show etherchannel load-balance
show etherchannel protocol
show lacp neighbor
show lacp internal
show lacp sys-id
show lacp counters
show pagp neighbor
show pagp internal
show pagp counters
show dtp
show dtp interface f0/1
show vtp status
show vtp password
show vtp counters
show port-security
show port-security address
show port-security interface f0/1
show errdisable recovery
show errdisable detect
show storm-control
show storm-control f0/1 broadcast
show ip dhcp snooping
show ip dhcp snooping binding
show ip dhcp snooping statistics
show ip arp inspection
show ip arp inspection vlan 1
show ip arp inspection interfaces
show ip arp inspection statistics
show ip source binding
show ip verify source
show power inline
show power inline f0/1
show sdm prefer
show monitor
show monitor session 1
show udld
show udld neighbors
show dot1x
show dot1x all
show authentication sessions
show mls qos
show mls qos interface f0/1
show auto qos
show switch
show ip igmp snooping
show ip route
show boot
show env all
show system mtu
show loop-detect
show macro auto device
show vlan access-map"""

PRIV_S = """~clear mac address-table dynamic
~clear mac address-table dynamic interface f0/1
~clear port-security all
~clear port-security sticky
~clear port-security dynamic
~clear spanning-tree detected-protocols
~clear spanning-tree counters
~clear ip dhcp snooping binding
~clear ip dhcp snooping statistics
~clear ip arp inspection statistics
~clear vtp counters
~clear lacp counters
~clear pagp counters
~clear errdisable interface f0/1 vlan
~debug spanning-tree events
~debug sw-vlan vtp events
~vlan database
~test cable-diagnostics tdr interface g0/1"""

CONF_S = """vlan 10
vlan 10,20,30
vlan 10-15
~no vlan 10
interface vlan 1
interface vlan 10
~no interface vlan 10
interface range f0/1 - 5
interface range f0/1-5
interface range f0/1 - 2 , f0/5
interface range f0/1 - 2, f0/7 - 9
interface range vlan 1 - 2
interface port-channel 1
~no interface port-channel 1
spanning-tree mode pvst
spanning-tree mode rapid-pvst
spanning-tree mode mst
spanning-tree vlan 1 root primary
spanning-tree vlan 1 root secondary
spanning-tree vlan 1,10 root primary
spanning-tree vlan 1 priority 4096
~no spanning-tree vlan 1 priority
spanning-tree vlan 1 hello-time 3
spanning-tree vlan 1 forward-time 20
spanning-tree vlan 1 max-age 25
~no spanning-tree vlan 1
~spanning-tree extend system-id
spanning-tree portfast default
spanning-tree portfast bpduguard default
spanning-tree portfast bpdufilter default
spanning-tree portfast edge default
spanning-tree portfast edge bpduguard default
spanning-tree loopguard default
spanning-tree pathcost method long
spanning-tree uplinkfast
spanning-tree backbonefast
spanning-tree mst configuration
spanning-tree mst 1 priority 4096
spanning-tree mst 1 root primary
vtp mode server
vtp mode client
vtp mode transparent
vtp mode off
vtp domain CCNA
vtp password cisco
vtp version 2
vtp pruning
errdisable recovery cause psecure-violation
errdisable recovery cause bpduguard
errdisable recovery cause all
errdisable recovery interval 60
~no errdisable recovery cause all
errdisable detect cause all
ip dhcp snooping
ip dhcp snooping vlan 10
ip dhcp snooping vlan 10,20
ip dhcp snooping vlan 10-20
~no ip dhcp snooping information option
ip dhcp snooping verify mac-address
ip dhcp snooping database flash:snoop.db
~no ip dhcp snooping
ip arp inspection vlan 10
ip arp inspection validate src-mac dst-mac ip
ip arp inspection filter ARPACL vlan 10
~no ip arp inspection vlan 10
arp access-list ARPACL
ip source binding aaaa.bbbb.cccc vlan 10 192.168.1.5 interface f0/1
mac address-table static aaaa.bbbb.cccc vlan 10 interface f0/1
mac address-table aging-time 600
~no mac address-table aging-time
mac access-list extended M1
port-channel load-balance src-dst-ip
port-channel load-balance src-mac
port-channel load-balance src-dst-mac
lacp system-priority 100
udld enable
udld aggressive
mls qos
mls qos trust cos
auto qos srnd4
monitor session 1 source interface f0/1
monitor session 1 source interface f0/1 both
monitor session 1 source vlan 10
monitor session 1 destination interface f0/2
~no monitor session 1
dot1x system-auth-control
sdm prefer lanbase-routing
sdm prefer dual-ipv4-and-ipv6 default
system mtu 1998
~no ip default-gateway
ip igmp snooping
vlan access-map VAM 10
vlan internal allocation policy ascending
power inline consumption default 15400"""

IF_ALL = """description Link to R2
~no description
shutdown
~no shutdown
speed 100
speed auto
~no speed
duplex full
duplex auto
~no duplex
bandwidth 10000
~no bandwidth
mtu 1400
~no cdp enable
cdp enable
~no lldp transmit
~no lldp receive
lldp transmit
lldp receive
load-interval 30
delay 100
keepalive 10
~no keepalive
logging event link-status
mdix auto
service-policy output POL1
service-policy input POL1
snmp trap link-status
ip access-group 10 in"""

IF_R = """ip address 172.16.1.1 255.255.255.0
ip address 172.16.2.1 255.255.255.0 secondary
ip address dhcp
~no ip address
ip helper-address 192.168.9.5
~no ip helper-address 192.168.9.5
ip mtu 1400
ip tcp adjust-mss 1360
ip access-group 100 in
ip access-group 100 out
ip access-group WEB in
~no ip access-group 100 in
ip nat inside
ip nat outside
~no ip nat inside
ip proxy-arp
~no ip proxy-arp
~no ip redirects
~no ip unreachables
~no ip directed-broadcast
~no ip route-cache
ip summary-address rip 10.0.0.0 255.0.0.0
ip summary-address eigrp 100 10.0.0.0 255.0.0.0
ip hello-interval eigrp 100 10
ip hold-time eigrp 100 30
ip bandwidth-percent eigrp 100 50
~ip split-horizon
~no ip split-horizon
ip split-horizon eigrp 100
~no ip split-horizon eigrp 100
ip rip version 2
ip rip send version 2
ip rip receive version 1 2
ip rip authentication mode md5
ip rip authentication key-chain KC1
ip authentication mode eigrp 100 md5
ip authentication key-chain eigrp 100 KC1
ip ospf 1 area 0
ip ospf cost 10
ip ospf priority 0
ip ospf hello-interval 5
ip ospf network point-to-point
ip flow ingress
ip flow egress
ip nbar protocol-discovery
ip policy route-map RM
ip virtual-reassembly
ip verify unicast source reachable-via rx
ip vrf forwarding RED
vrf forwarding RED
standby 1 ip 192.168.1.250
standby ip 192.168.1.250
standby 1 priority 110
standby 1 preempt
standby 1 preempt delay minimum 60
standby 1 track g0/0
standby 1 track g0/0 20
standby 1 track 1 decrement 20
standby 1 timers 1 3
standby 1 timers msec 200 msec 750
standby 1 authentication cisco
standby 1 authentication md5 key-string cisco
standby 1 name HSRP1
standby version 2
standby 1 ipv6 autoconfig
~no standby 1
~no standby 1 preempt
vrrp 1 ip 192.168.1.250
vrrp 1 priority 110
vrrp 1 preempt
vrrp 1 timers advertise 1
vrrp 1 authentication text cisco
vrrp 1 track 1 decrement 20
glbp 1 ip 192.168.1.250
glbp 1 priority 110
glbp 1 preempt
glbp 1 load-balancing round-robin
ipv6 address 2001:db8:1::1/64
ipv6 address 2001:db8:1::/64 eui-64
ipv6 address fe80::1 link-local
ipv6 address autoconfig
ipv6 address dhcp
ipv6 enable
~no ipv6 address
~no ipv6 address 2001:db8:1::1/64
~no ipv6 enable
ipv6 ospf 1 area 0
ipv6 ospf cost 10
ipv6 ospf priority 5
ipv6 traffic-filter V6ACL in
ipv6 nd other-config-flag
ipv6 nd managed-config-flag
ipv6 nd prefix 2001:db8:1::/64
ipv6 nd ra suppress
~no ipv6 nd ra suppress
ipv6 dhcp server V6POOL
ipv6 dhcp relay destination 2001:db8::5
ipv6 rip R6 enable
ipv6 eigrp 1
ipv6 mtu 1400
crypto map CM
media-type rj45
negotiation auto
tunnel source g0/0
pppoe enable
arp timeout 300
mac-address 0000.1111.2222"""

IF_S = """switchport mode access
switchport mode trunk
switchport mode dynamic auto
switchport mode dynamic desirable
~no switchport mode
switchport access vlan 10
~no switchport access vlan
switchport voice vlan 20
~no switchport voice vlan
switchport trunk native vlan 99
~no switchport trunk native vlan
switchport trunk allowed vlan 10,20
switchport trunk allowed vlan 10-20,30
switchport trunk allowed vlan all
switchport trunk allowed vlan none
switchport trunk allowed vlan add 30
switchport trunk allowed vlan remove 10
switchport trunk allowed vlan except 5
~no switchport trunk allowed vlan
switchport trunk pruning vlan 10
switchport trunk encapsulation dot1q
switchport nonegotiate
~no switchport nonegotiate
switchport host
switchport protected
switchport block unicast
switchport block multicast
switchport port-security
switchport port-security maximum 2
switchport port-security maximum 2 vlan access
switchport port-security violation shutdown
switchport port-security violation restrict
switchport port-security violation protect
switchport port-security mac-address sticky
switchport port-security mac-address aaaa.bbbb.cccc
switchport port-security mac-address sticky aaaa.bbbb.cccc
switchport port-security aging time 10
switchport port-security aging type inactivity
switchport port-security aging static
~no switchport port-security
~no switchport port-security maximum
~no switchport port-security violation
~no switchport port-security mac-address sticky
spanning-tree portfast
spanning-tree portfast trunk
spanning-tree portfast disable
spanning-tree portfast edge
spanning-tree portfast edge trunk
~no spanning-tree portfast
spanning-tree bpduguard enable
spanning-tree bpduguard disable
~no spanning-tree bpduguard
spanning-tree bpdufilter enable
spanning-tree guard root
spanning-tree guard loop
~no spanning-tree guard
spanning-tree link-type point-to-point
spanning-tree cost 10
spanning-tree vlan 1 cost 10
spanning-tree port-priority 64
spanning-tree vlan 1 port-priority 64
~no spanning-tree cost
channel-group 1 mode active
channel-group 1 mode passive
channel-group 1 mode on
channel-group 1 mode desirable
channel-group 1 mode auto
~no channel-group
~no channel-group 1
channel-protocol lacp
channel-protocol pagp
lacp port-priority 100
lacp rate fast
ip dhcp snooping trust
~no ip dhcp snooping trust
ip dhcp snooping limit rate 10
ip arp inspection trust
ip arp inspection limit rate 100
ip verify source
ip verify source port-security
storm-control broadcast level 50
storm-control broadcast level 50 30
storm-control multicast level 50
storm-control unicast level 50
storm-control action shutdown
storm-control action trap
power inline auto
power inline never
power inline static
power inline consumption 7000
udld port
udld port aggressive
dot1x pae authenticator
dot1x port-control auto
authentication port-control auto
authentication host-mode multi-auth
access-session port-control auto
mab
mls qos trust cos
mls qos trust dscp
mls qos trust device cisco-phone
mls qos cos 5
auto qos voip cisco-phone
auto qos voip trust
priority-queue out
srr-queue bandwidth share 10 10 60 20
speed 10
speed nonegotiate
negotiation auto"""

IF_3 = """~no switchport
no switchport;ip address 172.16.9.1 255.255.255.0
no switchport;ip ospf 1 area 0
no switchport;ip helper-address 192.168.9.5
no switchport;ipv6 address 2001:db8:9::1/64
no switchport;standby 1 ip 172.16.9.250"""

SVI = """ip address 192.168.10.254 255.255.255.0
ip address dhcp
~no ip address
description MGMT
shutdown
~no shutdown"""
SVI_3 = """ip helper-address 192.168.9.5
ip access-group 10 in
standby 1 ip 192.168.10.250
standby 1 priority 110
standby 1 preempt
standby version 2
ipv6 address 2001:db8:10::1/64
ip ospf 1 area 0"""
CONF_3 = """~ip routing
ip route 0.0.0.0 0.0.0.0 10.0.0.2
ip route 10.5.0.0 255.255.0.0 10.0.0.2 200
router ospf 1
router eigrp 100
router rip
ip dhcp pool LAN
ip dhcp excluded-address 192.168.1.1 192.168.1.10
ipv6 unicast-routing
ipv6 route ::/0 2001:db8::2
interface loopback 0
interface g1/0/1
interface g1/0/24
interface range g1/0/1 - 4
license right-to-use activate ipservicesk9
switch 1 priority 15
switch 1 renumber 2
ip access-list extended VACL"""

SUB = """encapsulation dot1q 10
encapsulation dot1Q 10 native
~no encapsulation dot1q
encapsulation dot1q 10;ip address 192.168.10.254 255.255.255.0
encapsulation dot1q 10;ip helper-address 192.168.9.5
encapsulation dot1q 10;ip nat inside
encapsulation dot1q 10;ip access-group 10 in
encapsulation dot1q 10;ip ospf 1 area 0
encapsulation dot1q 10;ipv6 address 2001:db8:10::1/64
encapsulation dot1q 10;standby 10 ip 192.168.10.250
encapsulation dot1q 10;description VLAN10
encapsulation dot1q 10;shutdown"""

VLAN = """name SALES
~no name
state active
state suspend
~state active
shutdown
~no shutdown
remote-span
mtu 1500
~exit"""

LINE = """password cisco
~no password
login
login local
login authentication default
~no login
exec-timeout 5 0
exec-timeout 0 0
exec-timeout 10
~no exec-timeout
logging synchronous
~no logging synchronous
transport input ssh
transport input telnet
transport input all
transport input none
transport input ssh telnet
transport input telnet ssh
transport output ssh
transport output telnet
transport output none
transport preferred none
access-class 10 in
access-class 10 out
access-class LAN in
access-class 10 in vrf-also
~no access-class 10 in
ipv6 access-class V6 in
privilege level 15
history size 50
session-limit 3
session-timeout 10
length 0
width 100
speed 9600
stopbits 1
databits 8
parity none
~no exec
motd-banner
exec-banner
autocommand show ip route
lockable
monitor
rotary 1
authorization exec default
accounting exec default
escape-character 3"""

DHCP = """network 192.168.1.0 255.255.255.0
network 192.168.1.0 /24
~no network
default-router 192.168.1.254
default-router 192.168.1.254 192.168.1.253
~no default-router
dns-server 8.8.8.8
dns-server 8.8.8.8 1.1.1.1
domain-name lab.local
lease 1
lease 0 12
lease 0 0 30
lease infinite
option 150 ip 192.168.1.5
option 43 hex f104c0a80105
option 66 ascii tftp.local
next-server 192.168.1.5
bootfile image.bin
netbios-name-server 192.168.1.5
netbios-node-type h-node
host 192.168.1.50 255.255.255.0
hardware-address aaaa.bbbb.cccc
client-identifier 01aa.bbbb.cccc.dd
client-name PC1
import all"""

ACLS = """permit 192.168.1.0 0.0.0.255
permit host 192.168.1.1
permit any
deny any log
10 permit 192.168.1.0 0.0.0.255
~no 10
remark users
permit 10.0.0.1"""
ACLE = """permit ip any any
permit tcp any host 10.0.0.5 eq 443
10 permit tcp any any eq 80
15 deny udp any any eq 53
permit tcp any any established
permit icmp any any echo
deny ip any any log
remark web
permit tcp any any range 5000 5010
permit tcp host 1.1.1.1 eq 80 any
~no 10
permit tcp any any eq www syn
permit ip any any dscp ef
permit ip any any time-range WORK
evaluate X"""
ACL6 = """permit ipv6 any any
permit tcp any host 2001:db8::5 eq 80
deny tcp any any eq telnet
permit icmp any any
deny ipv6 any any log
remark v6
sequence 10 permit ipv6 any any"""

RIP = """version 2
version 1
~no version
network 192.168.1.0
~no network 192.168.1.0
~no auto-summary
~auto-summary
passive-interface g0/1
passive-interface default
~no passive-interface g0/1
default-information originate
default-metric 2
distance 100
timers basic 30 180 180 240
maximum-paths 4
redistribute static
redistribute connected
redistribute ospf 1 metric 2
redistribute eigrp 100 metric 2
neighbor 10.0.0.2
offset-list 10 in 2
distribute-list 10 in"""
EIGRP = """network 192.168.1.0
network 192.168.1.0 0.0.0.255
~no network 192.168.1.0
~no auto-summary
auto-summary
eigrp router-id 1.1.1.1
~no eigrp router-id
passive-interface g0/1
passive-interface default
~no passive-interface g0/1
variance 2
maximum-paths 4
metric weights 0 1 0 1 0 0
distance eigrp 90 170
redistribute static
redistribute connected
redistribute ospf 1 metric 10000 100 255 1 1500
redistribute rip metric 10000 100 255 1 1500
default-metric 10000 100 255 1 1500
eigrp stub
eigrp stub connected summary
eigrp log-neighbor-changes
~no shutdown
neighbor 10.0.0.2 g0/0
timers active-time 3
distribute-list 10 in"""
OSPF = """router-id 1.1.1.1
network 10.0.0.0 0.0.0.3 area 0
passive-interface g0/1
passive-interface default
default-information originate
default-information originate always
auto-cost reference-bandwidth 1000
log-adjacency-changes
log-adjacency-changes detail
maximum-paths 2
distance 115
area 1 stub
area 0 authentication message-digest
redistribute static subnets
max-metric router-lsa
shutdown"""
OSPF6 = """router-id 1.1.1.1
passive-interface g0/1
passive-interface default
default-information originate
default-information originate always
auto-cost reference-bandwidth 1000
area 1 stub
area 1 range 2001:db8::/32
redistribute static
redistribute connected
maximum-paths 2
distance 115
log-adjacency-changes"""
BGP = """bgp router-id 1.1.1.1
neighbor 10.0.0.2 remote-as 65002
neighbor 10.0.0.2 update-source loopback 0
neighbor 10.0.0.2 next-hop-self
neighbor 10.0.0.2 description ISP
network 192.168.1.0 mask 255.255.255.0
redistribute connected"""
RADIUS = """address ipv4 192.168.1.5 auth-port 1812 acct-port 1813
address ipv4 192.168.1.5
key cisco
timeout 5
retransmit 3"""
TACACS = """address ipv4 192.168.1.5
key cisco
single-connection
timeout 5
port 49"""
AAAG = """server name RAD1
server 192.168.1.5"""
MSTC = """name REGION1
revision 1
instance 1 vlan 10,20
~show pending"""
SLA = """icmp-echo 10.0.0.2
icmp-echo 10.0.0.2 source-interface g0/0
icmp-echo 10.0.0.2 source-ip 10.0.0.1"""
SLAE = """frequency 10
timeout 1000
threshold 500"""
KEYC = """key 1
key 1;key-string cisco
key 1;cryptographic-algorithm hmac-sha-256"""
CMAP = """match protocol http
match access-group 100
match access-group name WEB
match ip dscp ef
match dscp ef
match cos 5
match any"""
PMAP = """class VOICE
class class-default"""
PMAPC = """priority percent 20
priority 1000
bandwidth percent 30
bandwidth 1000
fair-queue
random-detect
random-detect dscp-based
police 1000000
police cir 1000000
shape average 1000000
set dscp ef
set ip dscp af41
set cos 5
queue-limit 64"""
TUN = """ip address 172.16.100.1 255.255.255.252
tunnel source g0/0
tunnel source 10.0.0.1
tunnel destination 10.0.0.2
tunnel mode gre ip
keepalive 5 3
ip mtu 1400
ip ospf 1 area 0"""
DHCP6 = """address prefix 2001:db8:1::/64
dns-server 2001:db8::5
domain-name lab.local"""
ARCH = """path flash:backup
write-memory
time-period 1440
maximum 5
log config"""
PO = """switchport mode trunk
switchport trunk allowed vlan 10,20
switchport trunk native vlan 99
switchport mode access
switchport access vlan 10
description LAG
shutdown
~no shutdown"""

SECTIONS = [
 ('show', 'R23', '', SHOW_ALL, 1), ('show', 'R', '', SHOW_R, 1), ('show', '23', '', SHOW_S, 1),
 ('priv', 'R23', '', PRIV_ALL, 0), ('priv', 'R', '', PRIV_R, 0), ('priv', '23', '', PRIV_S, 0),
 ('config', 'R23', 'conf t', CONF_ALL, 0), ('config', 'R', 'conf t', CONF_R, 0), ('config', '23', 'conf t', CONF_S, 0), ('config', '3', 'conf t;ip routing', CONF_3, 0),
 ('if', 'R', 'conf t;int g0/2', IF_ALL, 0), ('if', '23', 'conf t;int f0/5', IF_ALL, 0), ('if', 'R', 'conf t;int g0/2', IF_R, 0), ('if', '23', 'conf t;int f0/5', IF_S, 0), ('if-L3', '3', 'conf t;ip routing;int f0/5', IF_3, 0),
 ('range', '23', 'conf t;int range f0/5 - 6', "switchport mode access\nswitchport access vlan 10\nshutdown\nspanning-tree portfast\nchannel-group 1 mode active\nswitchport port-security\ndescription X", 0),
 ('range', 'R', 'conf t;int range g0/1 - 2', "shutdown\n~no shutdown\ndescription X", 0),
 ('svi', '23', 'conf t;vlan 10;exit;int vlan 10', SVI, 0), ('svi-L3', '3', 'conf t;ip routing;vlan 10;exit;int vlan 10', SVI_3, 0),
 ('po', '23', 'conf t;int po1', PO, 0),
 ('subif', 'R', 'conf t;int g0/2.10', SUB, 0), ('loopback', 'R3', 'conf t;ip routing;int lo 0', "ip address 1.1.1.1 255.255.255.255\nipv6 address 2001:db8:f::1/128\ndescription ID\nshutdown\nip ospf 1 area 0", 0), ('tunnel', 'R', 'conf t;int tunnel 0', TUN, 0),
 ('vlan', '23', 'conf t;vlan 10', VLAN, 0),
 ('line con', 'R23', 'conf t;line con 0', LINE, 0), ('line vty', 'R23', 'conf t;line vty 0 4', LINE, 0),
 ('dhcp', 'R', 'conf t;ip dhcp pool LAN', DHCP, 0), ('dhcp', '3', 'conf t;ip routing;ip dhcp pool LAN', DHCP, 0), ('dhcp6', 'R', 'conf t;ipv6 dhcp pool V6', DHCP6, 0),
 ('acl std', 'R23', 'conf t;ip access-list standard LAN', ACLS, 0), ('acl ext', 'R23', 'conf t;ip access-list extended WEB', ACLE, 0), ('acl v6', 'R', 'conf t;ipv6 access-list V6', ACL6, 0),
 ('rip', 'R', 'conf t;router rip', RIP, 0), ('eigrp', 'R', 'conf t;router eigrp 100', EIGRP, 0), ('ospf', 'R', 'conf t;router ospf 1', OSPF, 0), ('ospfv3', 'R', 'conf t;ipv6 unicast-routing;ipv6 router ospf 1', OSPF6, 0), ('bgp', 'R', 'conf t;router bgp 65001', BGP, 0),
 ('radius', 'R23', 'conf t;aaa new-model;radius server RAD1', RADIUS, 0), ('tacacs', 'R23', 'conf t;aaa new-model;tacacs server TAC1', TACACS, 0), ('aaa group', 'R23', 'conf t;aaa new-model;aaa group server radius G', AAAG, 0),
 ('mst', '23', 'conf t;spanning-tree mst configuration', MSTC, 0), ('sla', 'R', 'conf t;ip sla 1', SLA, 0), ('sla-echo', 'R', 'conf t;ip sla 1;icmp-echo 10.0.0.2', SLAE, 0),
 ('key chain', 'R', 'conf t;key chain KC1', KEYC, 0), ('class-map', 'R23', 'conf t;class-map match-any VOICE', CMAP, 0), ('policy-map', 'R23', 'conf t;class-map match-any VOICE;exit;policy-map POL1', PMAP, 0), ('policy class', 'R23', 'conf t;class-map match-any VOICE;exit;policy-map POL1;class VOICE', PMAPC, 0), ('archive', 'R23', 'conf t;archive', ARCH, 0),
]
