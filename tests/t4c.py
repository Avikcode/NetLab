from h import session
def body(pg,errs):
    pg.evaluate("""()=>{S={d:[],l:[],n:1};logs={};modes={};
    const a=make('sw',200,100),b=make('sw',100,300),c=make('sw',300,300);connect(a,b);connect(b,c);connect(c,a);window.D={a,b,c};draw()}""")
    pg.wait_for_timeout(3800);pg.evaluate("draw()");pg.wait_for_timeout(300)
    print(pg.evaluate("[...document.querySelectorAll('#net>g>circle[r=\"5\"]')].map(c=>c.getAttribute('fill'))"),errs)
    pg.screenshot(path='stp2.png')
session(body)
