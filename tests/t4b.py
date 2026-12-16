from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const a=make('sw',200,100),b=make('sw',100,300),c=make('sw',300,300);connect(a,b);connect(b,c);connect(c,a);window.D={a,b,c};draw();modes[a.id]={m:'#',p:0}}""")
    print(pg.evaluate("(()=>{let o='';const say=s=>o+=s;const r=extra(D.a,'show spanning-tree',modes[D.a.id],say);return [r,o.slice(0,200)]})()"))
    print(pg.evaluate("String(stpVlans(D.a))+' | '+typeof showStpAll"),errs)
session(body)
