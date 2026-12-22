# פקודות שגם ציוד אמיתי מהדגם הזה דוחה (או שלא שייכות למצב הזה), ולכן לא נבדקות עליו
import re
SW = "23"
RULES = [
 ("R", "config", r"^(no )?vlan 10$|^interface vlan 1$"),            # 2911 without a switch module
 ("23", "config", r"^mls qos trust"),                                # an interface command
 ("23", "if", r"^mtu 1400$"),                                       # 1500-9198 on a switch
 ("2", "if", r"^switchport trunk encapsulation"),                    # 2960 has only 802.1Q
 ("R", "if", r"^ip rip version|^tunnel "),                          # ip rip send version / interface tunnel only
 ("R", "priv", r"^license boot"),                                   # a config command
 ("23", "priv", r"(source g0/0)$"),                                 # a 2960 has no address on a physical port
 ("2", "show", r"^show ipv6 interface brief$"),
]
def NOT_ON(dev, section, cmd):
    return any(dev in d and section == s and re.search(rx, cmd) for d, s, rx in RULES)
def FIX(dev, cmd):
    """the ports of the simulated switches are f0/1-24"""
    return re.sub(r"GigabitEthernet ?0/", "FastEthernet 0/", re.sub(r"\bg0/", "f0/", cmd)) if dev in SW else cmd
# IOS accepts these but does not write them to the running-config (default values, vlan.dat, NVRAM, line settings of the session)
HIDDEN = r"^(crypto key generate.*|default interface .*|logging (console|monitor|on)|cdp (run|advertise-v2|enable)|lldp (transmit|receive)|mdix auto|snmp trap link-status|config-register .*|snmp-server user .*|ip dhcp conflict logging|spanning-tree mode pvst|vtp (mode server|password .*|pruning)|errdisable detect cause all|ip dhcp snooping verify mac-address|ip access-list resequence .*|sdm prefer .*|system mtu .*|ip igmp snooping|switch 1 .*|ip proxy-arp|ip split-horizon.*|vrrp 1 preempt|negotiation auto|state active|remote-span|mtu 1500|history size .*|length .*|width .*|motd-banner|exec-banner|version 1|eigrp log-neighbor-changes|log-adjacency-changes|name SALES|interface null 0)$"
# what a command needs before it
NEED = [(r"^no interface loopback 0", "interface loopback 0;exit"),(r"^crypto key generate", "hostname R1;ip domain-name lab.com"), (r"^ip access-list resequence", "ip access-list extended WEB;permit tcp any any;5 permit udp any any;exit"),
 (r"pool P1( overload)?$", "ip nat pool P1 200.1.1.1 200.1.1.5 netmask 255.255.255.0"), (r"^ipv6 ospf 1 area", "ipv6 address 2001:db8:5::1/64"), (r"^switchport nonegotiate", "switchport mode trunk")]
# a network where every show command has something to show
RICH = {
 "R": ("en;conf t;hostname A;ip dhcp pool W;network 88.0.0.0 255.255.255.0;exit;ip domain-name lab.com;crypto key generate rsa modulus 1024;banner motd #hi#;snmp-server community c ro;snmp-server location LAB;snmp-server contact ME;access-list 10 permit any;ipv6 unicast-routing;ipv6 access-list V6;permit ipv6 any any;exit;aaa new-model;radius server R;address ipv4 10.0.0.2;key k;exit;tacacs server T;address ipv4 10.0.0.2;exit;key chain K;key 1;key-string x;exit;exit;class-map C;match any;exit;policy-map PM;class C;priority 100;exit;exit;"
  "ip sla 1;icmp-echo 10.0.0.2;exit;ip sla schedule 1 life forever start-time now;track 1 ip sla 1;exit;route-map RM permit 10;match ip address 10;exit;ip prefix-list PL permit 10.0.0.0/8;ipv6 dhcp pool P6;address prefix 2001:db8:1::/64;exit;flow monitor FM;exit;archive;path flash:cfg;exit;time-range TR;periodic daily 8:00 to 17:00;exit;ipv6 router ospf 1;router-id 1.1.1.1;exit;ipv6 route 2001:db8:9::/64 2001:db8:2::2;ip route 9.9.9.0 255.255.255.0 10.0.0.2;ip nat inside source static 192.168.1.5 10.0.0.9;router ospf 1;router-id 1.1.1.1;network 0.0.0.0 255.255.255.255 area 0;exit;router eigrp 1;network 10.0.0.0;network 192.168.1.0;no auto-summary;exit;router rip;version 2;network 10.0.0.0;exit;router bgp 65001;neighbor 10.0.0.2 remote-as 65002;exit;ip vrf RED;rd 1:1;exit;interface tunnel 0;ip address 172.16.0.1 255.255.255.252;tunnel source g0/0;tunnel destination 10.0.0.2;exit;"
  "int g0/0;ipv6 address 2001:db8:2::1/64;ipv6 ospf 1 area 0;standby 1 ip 10.0.0.3;vrrp 2 ip 10.0.0.1;glbp 3 ip 10.0.0.3;exit;int g0/1;standby 1 ip 192.168.1.250;ipv6 address 2001:db8:1::1/64;ipv6 dhcp server P6;service-policy output PM;ip nbar protocol-discovery;exit;int g0/2;no shut;ip address dhcp;end;debug ip icmp",
  "en;conf t;ipv6 unicast-routing;ipv6 router ospf 1;router-id 2.2.2.2;exit;router ospf 1;router-id 2.2.2.2;network 0.0.0.0 255.255.255.255 area 0;exit;router eigrp 1;network 10.0.0.0;exit;router rip;version 2;network 10.0.0.0;exit;ip dhcp pool Q;network 77.0.0.0 255.255.255.0;exit;int g0/2;ip address 77.0.0.1 255.255.255.0;no shut;int g0/0;standby 1 ip 10.0.0.3;ipv6 address 2001:db8:2::2/64;ipv6 ospf 1 area 0;end"),
 "S": ("en;conf t;hostname A;ip domain-name lab.com;crypto key generate rsa modulus 1024;banner motd #hi#;snmp-server community c ro;snmp-server location LAB;snmp-server contact ME;access-list 10 permit any;aaa new-model;radius server R;address ipv4 10.0.0.2;exit;tacacs server T;address ipv4 10.0.0.2;exit;key chain K;key 1;key-string x;exit;exit;class-map C;match any;exit;policy-map PM;class C;exit;exit;vlan access-map VM 10;action forward;exit;"
  "vlan 10;name SALES;exit;int vlan 10;ip address 10.0.0.1 255.255.255.0;no shut;exit;int f0/3;channel-group 1 mode active;exit;int f0/1;switchport mode trunk;service-policy input PM;end;debug spanning-tree events", "en;conf t;int f0/1;switchport mode trunk;end"),
}
RICH["2"] = RICH["S"]; RICH["3"] = (RICH["S"][0].replace(";vlan access-map", ";ip routing;ipv6 unicast-routing;ipv6 access-list V6;permit ipv6 any any;exit;int vlan 20;ipv6 address 2001:db8:20::1/64;exit;vlan access-map"), RICH["S"][1])
# IOS really prints nothing here
SILENT = r"^(show (ipv6 (access-list|interface)|frame-relay map|interfaces status err-disabled|.*\| include up)|show ipv6 dhcp binding)$"
