from h import session
def body(pg,errs):
    pg.click('#demo');pg.wait_for_timeout(300)
    pg.evaluate("()=>{R(S.d[1],'ping 10.0.0.2;ping 10.0.0.2;arp -a;arp -d;ping 192.168.1.10;')}")
    print(pg.evaluate("logs[S.d[1].id].slice(-1100)"))
    pg.evaluate("()=>{R(S.d[3],'en;sh ip arp;clear arp-cache;sh ip arp')}");print(pg.evaluate("logs[S.d[3].id].slice(-600)"),errs)
session(body)
