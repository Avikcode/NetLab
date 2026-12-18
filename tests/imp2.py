from h import session
CFG="""Building configuration...

Current configuration : 1234 bytes
!
version 15.1
service timestamps debug datetime msec
!
hostname EdgeR
!
enable secret 5 $1$abcd$xyz
!
ip dhcp excluded-address 192.168.1.250 192.168.1.254
!
ip dhcp pool LAN
 network 192.168.1.0 255.255.255.0
 default-router 192.168.1.254
 dns-server 8.8.8.8
!
interface GigabitEthernet0/0
 ip address 192.168.1.254 255.255.255.0
 duplex auto
 speed auto
 no shutdown
!
interface GigabitEthernet0/1
 ip address 10.0.0.1 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/2
 no ip address
 shutdown
!
router ospf 1
 network 10.0.0.0 0.255.255.255 area 0
!
ip route 172.16.0.0 255.255.0.0 10.0.0.2
!
banner motd ^C Hello ^C
!
line con 0
line vty 0 4
 login
!
end"""

def body(pg,errs):
    pg.click('#demo');pg.evaluate('pick([4])')
    if pg.locator('#dkmore').count(): pg.click('#dkmore')  # במצב dock הכפתור נמצא בתפריט "עוד"
    pg.click('#side button:text-matches("^(ייבוא הגדרות|Import config)")')
    pg.fill('textarea',CFG);pg.click('#mo');pg.wait_for_timeout(300)
    print('result box:',pg.evaluate("document.querySelector('textarea').value"))
    print('state',pg.evaluate("(()=>{const r=S.d[3];return [r.name,r.if[0],r.if[1],!!r.down?.[0],!!r.down?.[2],JSON.stringify(r.onets),JSON.stringify(r.routes),JSON.stringify(r.pools),JSON.stringify(r.excl),r.secret]})()"))
    pg.click('#mc')
    print('ping lan->server (router shut?)',pg.evaluate("[ping(S.d[0],'10.0.0.2')]"),errs)
session(body)
