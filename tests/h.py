# בדיקות דפדפן אמיתי (Playwright). הרצה: cd tests && python3 reg.py
# דפדפן אחר: NETLAB_BROWSER=webkit (המנוע של Safari) או NETLAB_BROWSER=firefox
import os
from playwright.sync_api import sync_playwright
HTML_PATH=os.environ.get('NETLAB_HTML',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','NetLab.html'))
HTML=open(HTML_PATH,encoding='utf-8').read()
def session(body):
    with sync_playwright() as p:
        b=getattr(p,os.environ.get('NETLAB_BROWSER','chromium')).launch();pg=b.new_page(viewport={'width':1280,'height':720})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/*',lambda r:r.fulfill(body=HTML,content_type='text/html; charset=utf-8') if r.request.url=='http://app.test/' else r.abort())
        pg.goto('http://app.test/')
        pg.evaluate("()=>{window.R=(d,a)=>a.split(';').forEach(c=>run(d,c))}")
        body(pg,errs);b.close()
