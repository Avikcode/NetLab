import pathlib,sys,re,json
from playwright.sync_api import sync_playwright
import os
u=pathlib.Path(os.environ.get('NETLAB_HTML', pathlib.Path(__file__).resolve().parent.parent / 'NetLab.html')).resolve().as_uri()
only=sys.argv[1:]
APPLY="""()=>{const e=EXS.find(x=>x.id==S.task.id);
 for(const [n0,cs] of Object.entries(e.sol)){const d=byName(n0.split(' ')[0]);
  for(const c0 of cs){const c=c0.split('   ')[0];
   const m=c.match(/^IP (\\S+) · (?:מסכה|mask) (\\S+)(?: · (?:שער|gateway) (\\S+))?/);
   if(m){hostSet(d,m[1],m[2],m[3]||'');continue}
   run(d,c)}}}"""
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':800});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(u)
    ids=pg.evaluate("EXS.map(e=>e.id)")
    bad=0
    for i in ids:
        if only and i not in only: continue
        pg.evaluate(f"taskOpen('ex','{i}')")
        chk="taskSteps().map(s=>{try{return !!s[1]()}catch(e){return 'ERR '+e}})"
        before=pg.evaluate(chk)
        pg.evaluate(APPLY)
        after=pg.evaluate(chk)
        ok=all(x is True for x in after) and before[0] is not True
        if not ok: bad+=1
        print(('OK ' if ok else 'BAD'),i,'before',before,'after',after)
        if not ok: print('   log:',json.dumps(pg.evaluate("Object.fromEntries(S.d.map(d=>[d.name,String(logs[d.id]||'').split('\\n').filter(l=>/%|Invalid|Incomplete/.test(l)).slice(-6)]))"),ensure_ascii=False))
    # the prompts written in the solutions are the real ones of the simulator
    if not only:
        w=pg.evaluate("""()=>{const o=[];EXS.forEach(e=>{taskOpen('ex',e.id);const at={};for(const [n,cs] of Object.entries(e.sol)){const d=byName(n.split(' ')[0])||S.d.find(x=>x.name.startsWith(n.split(' ')[0])),P=solPrompts(n,cs,at);
          cs.forEach((c,i)=>{if(/^IP /.test(c)){if(P[i][0])o.push([e.id,c]);return}const real=echoPr(d);if(c!='1024'&&P[i][0]!=real||P[i][1]!=c)o.push([e.id,n,c,P[i][0],real]);run(d,c.split('   ')[0])})}
          S.task.sol=true;taskUI();const u=document.querySelectorAll('#task .cmds>div').length;if(u!=Object.values(e.sol).flat().length)o.push([e.id,'rows',u])});return o}""")
        for x in w: bad+=1; print('BAD prompt',x)
    print('bad',bad,'of',len(ids),'errors',errs);b.close()
