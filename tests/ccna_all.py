# מריץ כל פקודת CCNA (ccna_list.py) על המכשירים שתומכים בה: אסור שתידחה, ופקודת הגדרה חייבת להופיע ב-running-config
import sys
from h import session
from ccna_list import SECTIONS
from ccna_no import NOT_ON,FIX,HIDDEN,NEED,RICH,SILENT
import re
V='-v' in sys.argv; DEV=''.join(a for a in sys.argv[1:] if a in('R','2','3')) or 'R23'; # ccna_all.py R / 2 / 3 = רק דגם אחד
BAD=[]; N=[0]
JS="""([typ,mod,pre,list,rich])=>list.map(raw0=>{
  const [raw,need,quiet]=raw0, c=raw.replace(/^~/,''); S={d:[],l:[],n:1,t:[]}; S.odr={}; logs={}; modes={};
  const a=make(typ,200,200),z=make('rt',500,200); a.name='A'; z.name='Z'; a.model=mod; if(typ=='rt'){connect(a,z);if(rich){S.l.push({a:a.id,ap:2,b:z.id,bp:2})}} else if(rich){z.t='sw';z.model='2960';z.if=[];connect(a,z)}
  const g=(d,x)=>x.split(';').forEach(k=>k&&run(d,k)), P=x=>x.split(';');
  if(typ=='rt'){g(a,'en;conf t;int g0/0;ip add 10.0.0.1 255.255.255.252;no shut;int g0/1;ip add 192.168.1.254 255.255.255.0;no shut;end');g(z,'en;conf t;int g0/0;ip add 10.0.0.2 255.255.255.252;no shut;end')}
  if(rich){logs={};g(z,rich[1]);g(a,rich[0]);window.RLOG=logs[a.id]+logs[z.id];;a.hist=['show run']}
  modes[a.id]={m:'#',p:0}; let why='',o='';
  try{ g(a,pre); if(need)g(a,need); const parts=c.split(';'), last=parts.pop(); parts.forEach(k=>run(a,k)); const pm=JSON.stringify(modes[a.id]); const before=config(a), st=JSON.stringify(a); logs[a.id]=''; run(a,last);
    o=(logs[a.id]||'').split('\\n').slice(1).join('\\n').trim(); const after=config(a);
    if(/% ?(Invalid|Incomplete|Ambiguous|Unrecog|Unknown command|Not supported)|לא נתמ|אין בנתב/i.test(o)) why='REJECT';
    else if(raw[0]!='~'&&!quiet&&pre&&before==after&&pm==JSON.stringify(modes[a.id])) why=st==JSON.stringify(a)?'NO EFFECT':'NOT IN CONFIG';
    else if(!pre&&!quiet&&/^show/.test(c)&&!o) why='EMPTY'
  }catch(e){why='CRASH '+e}
  return [raw,why,o]})"""
def body(pg,errs):
    for name,devs,pre,txt,_ in SECTIONS:
        L=[x for x in txt.split('\n') if x]
        for dv in devs:
            if dv not in DEV: continue
            typ,mod={'R':('rt','2911'),'2':('sw','2960'),'3':('sw','3650')}[dv]
            for raw,why,o in pg.evaluate(JS,[typ,mod,FIX(dv,pre),[[FIX(dv,x),next((n for r,n in NEED if re.search(r,x.lstrip('~'))),''),bool(re.search(SILENT if not pre else HIDDEN,x.lstrip('~')))] for x in L if not NOT_ON(dv,name,x.lstrip('~'))],RICH[dv] if not pre else None]):
                N[0]+=1
                if why: BAD.append((name,mod,raw,why)); print(f'{name:12}{mod:5}{why:14}{raw:62}{o[:70]!r}')
                elif V: print(f'{name:12}{mod:5}ok            {raw:62}{o[:70]!r}')
    log=pg.evaluate('window.RLOG||""')
    if V: print(log)
    if errs: BAD.append(('errors',errs)); print(errs)
session(body)
print('ccna_all commands',N[0],'bad',len(BAD))
