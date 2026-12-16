from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};const sw=make('sw',300,250),pc=make('pc',200,400);connect(sw,pc);window.D={sw,pc};draw()}""")
    R=lambda d,c:pg.evaluate("([d,c])=>R(D[d],c)",[d,c])
    O=lambda d:pg.evaluate("(d)=>logs[D[d].id]",d)
    R('sw','en;conf t;int range f0/1-2;description USERS;speed 100;duplex full;exit;int f0/1;description PC1;end;show interfaces status')
    print(O('sw')[-3400:-2900])
    R('sw','sh int desc');print(O('sw')[-1200:-800])
    R('sw','show run');o=O('sw');i=o.rfind('Switch1# show run');print(o[i:i+400])
    R('sw','conf t;int f0/2;no description;no speed;end;show run');o=O('sw');i=o.rfind('Switch1# show run');print(o[i:i+400])
    print(errs)
session(body)
