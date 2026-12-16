from h import session
CHK="""()=>{const g=document.querySelector('#net>g');const T=[...g.querySelectorAll('text:not([data-t])')].map(t=>{const b=t.getBoundingClientRect();return{t:t.textContent,l:b.left,r:b.right,tp:b.top,b:b.bottom}});let n=[];for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j];if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>1&&Math.min(a.b,b.b)-Math.max(a.tp,b.tp)>1)n.push(a.t+'~'+b.t)}return n}"""
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};const sw=make('sw',500,300),r=make('rt',500,160);
    const a=make('pc',500,440),b=make('pc',350,300),c=make('pc',650,300),d=make('sv',420,420),e=make('pc',580,420);
    [[sw,r],[sw,a],[sw,b],[sw,c],[sw,d],[sw,e]].forEach(x=>connect(...x));
    iface(a,0).ip='192.168.1.10';iface(b,0).ip='192.168.1.11';iface(c,0).ip='192.168.1.12';iface(r,0).ip='192.168.1.1';
    pick([]);draw()}""")
    pg.evaluate("()=>{draw()}");pg.wait_for_timeout(300);pg.screenshot(path='l2.png');print('overlaps:',pg.evaluate(CHK),errs)
session(body)
