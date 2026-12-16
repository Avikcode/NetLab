from h import session
def body(pg,errs):
    pg.click('#demo');pg.wait_for_timeout(300)
    pg.evaluate("()=>{R(S.d[3],'en;ping 10.0.0.2;ping 10.0.0.2;ping 192.168.1.10;ping 10.0.0.99;sh ip arp');}")
    print(pg.evaluate("logs[S.d[3].id].slice(-1500)"))
    pg.evaluate("()=>{R(S.d[0],'arp -a;ping 10.0.0.2;ping 10.0.0.2;arp -a')}")
    print(pg.evaluate("logs[S.d[0].id].slice(-900)"))
    pg.evaluate("()=>{R(S.d[4],'arp -a')}");print(pg.evaluate("logs[S.d[4].id].slice(-300)"),errs)
session(body)
