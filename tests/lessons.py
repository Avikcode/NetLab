import pathlib
from playwright.sync_api import sync_playwright
import os
u=pathlib.Path(os.environ.get('NETLAB_HTML', pathlib.Path(__file__).resolve().parent.parent / 'NetLab.html')).resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':860});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(u)
    print('missing ex:',pg.evaluate("LESSONS.flatMap(l=>(l.ex||[]).filter(e=>!EXS.some(x=>x.id==e)).map(e=>l.id+':'+e))"))
    print('bad quiz:',pg.evaluate("LESSONS.flatMap(l=>l.quiz.filter(q=>q.length!=4||!q[1][q[2]]).map(q=>l.id))"))
    pg.click('#learn') if pg.query_selector('#learn') else pg.evaluate("learnOpen()")
    pg.wait_for_timeout(300)
    print('active tab:',pg.evaluate("document.querySelector('#learnbox .ltabs .on')?.textContent"), 'tabs:',pg.evaluate("[...document.querySelectorAll('#learnbox .ltabs button')].map(b=>b.textContent)"))
    pg.screenshot(path='/tmp/ls_list.png')
    ids=pg.evaluate("lsOrder().map(l=>l.id)")
    for i in ids:
        pg.click(f'#learnbox [data-ls="{i}"]') if pg.query_selector(f'#learnbox [data-ls="{i}"]') else pg.click('#learnbox .lsback') or pg.click(f'#learnbox [data-ls="{i}"]')
        # answer: one wrong first then right
        for q in pg.query_selector_all('#learnbox .lq'):
            w=q.query_selector('button[data-ok="0"]'); w.click()
            q.query_selector('button[data-ok="1"]').click()
        if i=='osi': pg.screenshot(path='/tmp/ls_osi.png',full_page=False)
        if i=='subnet':
            pg.evaluate("document.querySelector('#learnbox [data-p=ls]').scrollTop=99999");pg.wait_for_timeout(100);pg.screenshot(path='/tmp/ls_sub_end.png')
        pg.click('#learnbox .lsback')
    print('done:',pg.evaluate("Object.keys(DONE()).filter(k=>k.startsWith('ls-')).length"),'of',len(ids))
    pg.screenshot(path='/tmp/ls_list_done.png')
    # tab switch & persistence
    pg.click('#learnbox .ltabs [data-t=ex]');print('ex visible:',pg.evaluate("!document.querySelector('#learnbox [data-p=ex]').hidden && document.querySelector('#learnbox [data-p=ls]').hidden"))
    pg.click('#learnbox .ltabs [data-t=ls]');pg.click('#learnbox [data-ls="ospf"]')
    pg.click('#learnbox #lclose');pg.evaluate("learnOpen()");print('reopen lesson:',pg.evaluate("document.querySelector('#learnbox [data-p=ls]').dataset.view"))
    pg.click('#learnbox .lsex [data-ex="ospf3"]');pg.wait_for_timeout(300);print('task:',pg.evaluate("S.task&&S.task.id"))
    pg.evaluate("learnOpen('ls')");pg.click('#learnbox .lsback');pg.click('#learnbox [data-ls="subnet"]');pg.click('#learnbox [data-subtab]');print('sub tab:',pg.evaluate("document.querySelector('#learnbox .ltabs .on').dataset.t"))
    pg.evaluate("document.getElementById('learnbox').remove()");pg.set_viewport_size({'width':420,'height':800});pg.evaluate("learnOpen('ls')");pg.wait_for_timeout(200);pg.screenshot(path='/tmp/ls_narrow.png')
    print('errors',errs);b.close()
