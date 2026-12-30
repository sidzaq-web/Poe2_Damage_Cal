// Conditional bonuses: lists every modifier that only works in some situation, with worst, current and best case DPS.
globalThis.Cond=(()=>{
const $=i=>document.getElementById(i),pc=(a,b)=>a>0?(b/a-1)*100:0,sg=n=>(n>=0?'+':'−')+Math.abs(n).toFixed(1)+'%',cl=n=>Math.abs(n)<.05?'':n>0?'gd':'dn';
// Situations that cannot both be true. Each pair is two sides of one choice.
const PAIR=[[/^while on low life/i,/^while (on full life|above 90% maximum life)/i],[/enemies on low life/i,/enemies on full life/i],[/higher percentage of life/i,/lower percentage of life/i],[/if you've dealt a critical hit/i,/if you haven't dealt a critical hit/i],[/within [\d.]+m|close range/i,/further than|long range/i],[/^while moving/i,/^while stationary/i],[/^while on low mana|^if on low mana/i,/full mana|above 90% maximum mana|not on low mana/i],[/human form/i,/animal form/i],[/unique enem/i,/normal enem/i]];
let X,run=null,rows=[],force={};
const cap=t=>t[0].toUpperCase()+t.slice(1);
function gather(conds){const m=new Map();for(const c of conds){let r=m.get(c.key);if(!r)m.set(c.key,r={key:c.key,def:c.def,val:c.val,max:c.max,count:c.count,open:c.open,lock:c.lock,free:c.free||{},lines:new Map()});r.max=Math.max(r.max,c.max,c.open?c.val:0);const k=c.line+'|'+c.src,l=r.lines.get(k);l?l.n++:r.lines.set(k,{t:c.line,src:c.src,n:1})}return[...m.values()]}
// Coward's Legacy and similar items let both sides of a life pair be true.
const pairs=()=>{const f=rows[0]?.free||{};return PAIR.filter((p,i)=>!(i===0&&f.me)&&!(i===1&&f.foe))};
function cases(now){const off={};rows.forEach(r=>off[r.key]=0);const z=run(off).tot;rows.forEach(r=>{r.eff=run({...off,[r.key]:r.max}).tot-z});
 const pickd=s=>{const f={...off};rows.forEach(r=>{if(s*r.eff>z*1e-6)f[r.key]=r.max});for(const[a,b]of pairs()){const A=rows.filter(r=>f[r.key]&&a.test(r.key)),B=rows.filter(r=>f[r.key]&&b.test(r.key));if(A.length&&B.length){const w=L=>L.reduce((t,r)=>t+s*r.eff,0),lose=w(A)>=w(B)?B:A;lose.forEach(r=>f[r.key]=0)}}return f};
 let best=pickd(1),worst=pickd(-1),b=run(best).tot,w=run(worst).tot;const mine=Object.fromEntries(rows.map(r=>[r.key,r.val]));if(now>b){best=mine;b=now}if(now<w){worst=mine;w=now}return{best,worst,b,w}}
let last=null;
function draw(r,conds,f){run=r;force=f;const box=$('cond');$('csec').hidden=!conds;if(!conds)return;rows=gather(conds);
 if(!rows.length){box.innerHTML='<p>No conditional damage bonuses were found on this build.</p>';return}
 const now=run(force).tot,c=last=cases(now),m=Math.max(c.b,now,c.w,1),bar=(t,v,k,h)=>`<div class="cb ${k}"><span>${t}</span><i style="width:${v/m*100}%"></i><b>${X.fmt(v)}</b><small class="${cl(pc(now,v))}">${k==='nw'?'':sg(pc(now,v))}</small></div>`;
 rows.forEach(r=>{r.now=pc(run({...force,[r.key]:0}).tot,run({...force,[r.key]:r.val||r.max}).tot)});rows.sort((a,b)=>Math.abs(b.now)-Math.abs(a.now));
 box.innerHTML=bar('Worst case',c.w,'')+bar('Now',now,'nw')+bar('Best case',c.b,'bs')+`<div class="row" style="margin:12px 0 18px"><button data-c="worst">Use worst case</button><button data-c="best">Use best case</button><button data-c="mine"${Object.keys(force).length?'':' disabled'}>Back to my build's settings</button></div>
 <div class="cl">${rows.map((r,i)=>`<div class="cr${r.val?' on':''}"><label>${r.count?`<input type="number" min="0" max="${r.open?999:r.max}" step="1" inputmode="numeric" data-r="${i}" id="cn${i}" value="${r.val}">`:`<input type="checkbox" data-r="${i}" id="cn${i}"${r.val?' checked':''}${r.lock?' disabled':''}>`}<b>${X.esc(cap(r.key))}</b></label><span class="${r.lock?'':cl(r.now)}">${r.lock?'Always on':sg(r.now)}</span>${r.lock?`<p class="lk">${X.esc(r.lock)} makes this always true.</p>`:''}<ul>${[...r.lines.values()].map(l=>`<li>${X.esc(l.t)} <span class="dim">${X.esc(l.src)}${l.n>1?', '+l.n+' times':''}</span></li>`).join('')}</ul></div>`).join('')}</div>`}
const shot=f=>{const o={};for(const r of rows){const v=f[r.key]??0;if(!r.lock&&v!==r.def)o[r.key]=v}return o};
function init(x){X=x;const box=$('cond');box.addEventListener('change',e=>{const i=e.target.dataset.r;if(i==null)return;const r=rows[i],v=r.count?Math.max(0,Math.min(r.open?999:r.max,Math.round(+e.target.value||0))):+e.target.checked,f={...force};const put=(z,x)=>{if(x===z.def)delete f[z.key];else f[z.key]=x};put(r,v);if(v)for(const[a,b]of pairs()){const other=a.test(r.key)?b:b.test(r.key)?a:null;if(other)rows.forEach(z=>{if(z!==r&&z.val&&!z.lock&&other.test(z.key))put(z,0)})}X.change(f);const k=r.key,n=rows.findIndex(z=>z.key===k);$('cn'+n)?.focus({preventScroll:true})});
 box.addEventListener('click',e=>{const c=e.target.closest('button')?.dataset.c;if(!c)return;X.change(c==='mine'?{}:shot(last[c]))})}
return{init,draw}})();
