from h import session
def body(pg,errs):
    pg.click('#demo');pg.wait_for_timeout(300)
    def show(dev,cmds,tag):
        pg.evaluate("([i,c])=>{logs[S.d[i].id]='';modes={};R(S.d[i],c)}",[dev,cmds]);t=pg.evaluate("logs[S.d[%d].id]"%dev);print('---',tag);print(t[-700:].replace('\n',' | '))
    show(3,'?','router >')
    show(3,'en;?','router #')
    show(3,'en;conf t;?','router (config)')
    show(3,'en;conf t;int g0/0;?','router (config-if)')
    show(3,'en;conf t;router ospf 1;?','router (config-router)')
    show(3,'en;conf t;do sh?','do sh?')
    show(3,'en;conf t;do show ?','do show ?')
    show(2,'en;conf t;int f0/1;?','switch if')
    show(2,'en;conf t;int f0/1;switchport ?','switchport ?')
    show(2,'en;conf t;?','sw config')
    print(errs)
session(body)
