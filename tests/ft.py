from playwright.sync_api import sync_playwright
import sys
import os
F=os.environ.get('NETLAB_HTML',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','NetLab.html'))
with sync_playwright() as p:
    for name in ['chromium','webkit','firefox']:
        try: b=getattr(p,name).launch()
        except Exception as e: print(name,'not installed');continue
        for label,opts in [('file://',{}),('mobile',{'viewport':{'width':390,'height':780},'is_mobile':True,'has_touch':True}),('no-storage',{})]:
            ctx=b.new_context(**opts);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:120]))
            if label=='no-storage': ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('denied')}})")
            pg.goto('file://'+F);pg.wait_for_timeout(500)
            try:
                n=pg.evaluate("[document.querySelectorAll('header button').length,typeof S]")
                pg.click('#demo');d=pg.evaluate("S.d.length")
            except Exception as e: n='ERR';d=str(e)[:80]
            print(name,label,n,d,errs[:3])
        b.close()
