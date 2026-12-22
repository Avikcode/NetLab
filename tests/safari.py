# סרגל בשכבת ציור משלו, רשימות בחירה זהות בכל דפדפן, ותוצאת "בדיקה" שרואים אותה
from h import session
BAD=[]
def body(pg,errs):
    def ok(n,c,i=''):
        print('ok  ' if c else 'BAD ',n,'' if c else i)
        if not c: BAD.append(n)
    pg.evaluate("()=>{S={d:[],l:[],n:1,t:[]};pick([]);draw();panel()}")
    pg.click('#audit'); ok('empty lab is explained',pg.locator('#auditres').is_visible() and pg.locator('#auditres div').count()==1,pg.locator('#sharebox').count())
    pg.click('#sharebox .shx')
    pg.evaluate("()=>{make('rt',300,200);make('pc',500,200);draw()}")
    pg.click('#audit'); ok('problems are listed',pg.locator('#auditres').is_visible() and pg.locator('#auditres div').count()>=2)
    pg.click('#sharebox .shx'); ok('window closes',pg.locator('#sharebox').count()==0)
    ok('toolbar has its own layer',pg.evaluate("()=>getComputedStyle(document.querySelector('#top')).willChange")=='transform')
    pg.click('#settings'); s=pg.evaluate("()=>[...document.querySelectorAll('select')].filter(x=>x.offsetWidth).map(x=>[getComputedStyle(x).appearance,x.offsetHeight])")
    ok('lists look the same everywhere',s and all(a=='none' and h>=26 for a,h in s),s)
    pg.screenshot(path='safari.png'); ok('no page errors',not errs,errs)
session(body)
print('safari bad',len(BAD),BAD)
