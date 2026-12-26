# A shared lab where every value and every field name is replaced by HTML: nothing may run and nothing may become an element.
# The browser lock (CSP) is checked on its own. python3 xss.py
from h import session
JS="""async()=>{const CSP0=document.querySelectorAll('meta[http-equiv]').length;window.HIT=0;const P='<img src=x onerror="HIT++">\\'"><svg onload=HIT++>';
 const bad=[],seen=new Set();let n=0,ok=0;
 const labs=['basic','dhcp','ssh','pat','acl','hsrp','ospf','rip','eigrp','snoop','ospfv3','capstone','vlan','roas','etherchannel','portsec'].filter(i=>EXS.some(x=>x.id==i));
 const use=()=>{draw();for(const d of S.d){pick([d.id]);draw()}audit();for(const d of S.d)if(d.t=='rt'||d.t=='sw')config(d);tabs()};
 for(const id of labs){const e=EXS.find(x=>x.id==id);S={d:[],l:[],n:1,t:[],v2:1};logs={};modes={};e.build();
  for(const [n0,cs] of Object.entries(e.sol)){const d=byName(n0.split(' ')[0]);if(d)cs.forEach(c=>{if(!/^IP /.test(c))run(d,c.split('   ')[0])})}
  const base=JSON.parse(JSON.stringify(labPack()));base.t=[{x:50,y:50,s:'note'}];
  const paths=[];const walk=(o,p)=>{for(const k in o){const v=o[k];paths.push([...p,k,1]);if(v&&typeof v=='object')walk(v,[...p,k]);else paths.push([...p,k,0])}};walk(base,[]);
  base.d.forEach((d,i)=>{for(const k of ['model','kind','desc','gw','dns','motd','domain'])if(d[k]===undefined)paths.push(['d',i,k,0])});
  for(const q of paths){const p=q.slice(0,-1),key=q.at(-1),sig=id.slice(0,0)+p.map(x=>/^\\d+$/.test(x)?'#':x).join('.')+key;if(seen.has(sig))continue;seen.add(sig);
   const o=JSON.parse(JSON.stringify(base));let t=o;for(const s of p.slice(0,-1))t=t[s];const k=p.at(-1);if(key){if(Array.isArray(t))continue;t[P]=t[k];delete t[k]}else t[k]=P;
   n++;let v=false;try{v=labValid(o)}catch(x){bad.push(['labValid throws',sig])}if(!v)continue;ok++;
   HIT=0;try{T={l:[''],i:0,names:[]};labLoad(o,'x',0);use()}catch(x){}
   await new Promise(r=>setTimeout(r,4));const m=document.querySelectorAll('img[src="x"],svg[onload]').length;if(HIT||m){bad.push([sig,HIT,m]);document.querySelectorAll('img[src="x"],svg[onload]').forEach(x=>x.remove())}}}
 /* the lock: even markup that got into the page cannot run */
 HIT=0;const z=document.createElement('div');z.innerHTML='<img src=x onerror="HIT++"><svg onload="HIT++"></svg>';document.body.append(z);const s=document.createElement('script');s.textContent='HIT++';document.body.append(s);await new Promise(r=>setTimeout(r,150));
 if(HIT)bad.push(['CSP lets code run',HIT]);z.remove();if(CSP0!=1)bad.push(['no CSP',CSP0]);
 /* good labs still open */
 let good=0;EXS.forEach(e=>{S={d:[],l:[],n:1,t:[],v2:1};e.build();if(labValid(JSON.parse(JSON.stringify(labPack()))))good++;else bad.push(['good lab refused',e.id])});
 return {n,ok,good,bad}}"""
def b(pg,e):
    r=pg.evaluate(JS)
    for x in r['bad']: print('BAD',x)
    print('xss changed',r['n'],'opened',r['ok'],'good labs',r['good'],'bad',len(r['bad']),[x for x in e if 'HIT' in x])
session(b)
