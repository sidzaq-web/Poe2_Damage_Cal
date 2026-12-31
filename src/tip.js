// Skill cards for every "Grants Skill" line, and the hover box that can be locked with Alt.
globalThis.Skill=(()=>{
let S=null;const RX=/Grants Skill: (?:Level (?:\(([\d.]+)-([\d.]+)\)|([\d.]+)) )?(.+)$/i,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
async function load(){if(S)return S;const r=await fetch('skills.json');if(!r.ok)throw Error('Could not load the skill descriptions. Reload the page and try again.');const m=new Map();for(const x of await r.json())m.set(x.n.toLowerCase(),x);return S=m}
const read=l=>{const m=String(l).match(RX);return m?{name:m[4].trim(),lv:Math.floor(+m[3]||(+m[1]+ +m[2])/2||0)}:null};
function card(l){const q=read(l);if(!q)return'';const s=S?.get(q.name.toLowerCase());if(!s)return`<div class="skc"><b>${esc(q.name)}</b><p>No description is available for this skill yet.</p></div>`;
 const ks=Object.keys(s.L).map(Number).sort((a,b)=>a-b),want=q.lv||20,k=ks.reduce((b,x)=>Math.abs(x-want)<Math.abs(b-want)?x:b,ks[0]),e=s.L[k]||{p:[]},f=[];
 if(e.co)f.push('Cost '+Object.entries(e.co).map(([a,b])=>b+' '+(a==='ES'?'Energy Shield':a)).join(', '));if(s.a)f.push('Uses your attack time');else if(s.ct)f.push(s.ct+'s cast time');if(e.cd)f.push(e.cd+'s cooldown'+(e.us>1?', '+e.us+' uses':''));
 return`<div class="skc"><b>${esc(s.n)}</b>${s.t?`<small>${esc(s.t)}</small>`:''}${f.length?`<small>${esc(f.join('. '))}</small>`:''}<p>${esc(s.d||'This skill has no description text.')}</p>${e.p.map(p=>`${p.l?`<h5>${esc(p.l)}</h5>`:''}<ul>${p.s.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('')}${e.p.length?`<small>Numbers are for skill level ${k}.</small>`:''}</div>`}
// Skill and support gems in the build. The text of every gem at every level is only fetched when a gem is first shown.
let GM=null,GP=null,GN=null;const gems=()=>GP??=fetch('gems.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{GN=new Map(Object.entries(d.s).map(([id,x])=>[x[0].toLowerCase(),id]));return GM=d}).catch(()=>{GP=null});
const part=L=>{let h='',open=false;for(const x of L){if(x[0]==='>'){h+=(open?'</ul>':'')+`<h5>${esc(x.slice(1))}</h5>`;open=false}else{h+=(open?'':'<ul>')+`<li>${esc(x)}</li>`;open=true}}return h+(open?'</ul>':'')};
function gem(d){const n=d.gn,lv=+d.gl||0,base=+d.gb||0;if(!GM)return`<div class="skc"><b>${esc(n)}</b><p>Loading…</p></div>`;
 const u=GM.u[d.gem];if(u){const s=PoB.supOf(d.gem),w=PoB.supWhen(d.gem);return`<div class="skc gc${s?.c||0}"><b>${esc(s?.n||n)}</b><small>Support gem${s?.l?', Lineage':''}</small>${s?.t?`<p>${esc(s.t)}</p>`:''}${u.length?part(u):''}${w?`<small class="gw">${esc(w)}</small>`:s?.z?'<small class="gw">Has effects that are not counted in the damage here.</small>':''}</div>`}
 const x=GM.s[d.gem]||GM.s[GN.get(String(n).toLowerCase())];if(!x)return card(`Grants Skill: ${lv?`Level ${lv} `:''}${n}`);
 let best=null;for(const[t,ls,c,cols]of x[3])for(let i=0;i<c;i++){const l=Array.isArray(ls)?ls[i]:ls+i,g=Math.abs(l-(lv||20));if(!best||g<best.g)best={g,l,t,i,cols}}if(!best)return card(`Grants Skill: ${n}`);
 const v=best.cols.map(c=>c.split(' ')[best.i]),L=best.t.replace(/\{(\d+)\}/g,(_,k)=>v[k]).split('\n'),m=L.shift();
 return`<div class="skc"><b>${esc(x[0])}</b>${x[1]?`<small>${esc(x[1])}</small>`:''}${m?`<small>${esc(m)}</small>`:''}<p>${esc(x[2])}</p>${part(L)}<small>Numbers are for skill level ${best.l}${base&&base!==best.l?`. The gem is level ${base}, the rest comes from your gear, passives and supports`:''}.</small></div>`}
const has=l=>!!read(l),cards=L=>(L||[]).filter(has).map(card).join('');
// Marks the skill name inside a line so it can be hovered or tapped.
const mark=(l,plain)=>{const q=read(l);if(!q)return esc(l);const i=l.lastIndexOf(q.name),t=plain?'span':'button';return esc(l.slice(0,i))+`<${t} class="sk"${plain?'':' type="button"'} data-skill="${esc(l)}">${esc(q.name)}</${t}>`};
return{gem,gems,load,card,cards,mark,has}})();
globalThis.Tip=(()=>{
let el,lock=false,pin=false,want=null,free=null;
const vis=()=>el&&!el.hidden;
function place(x,y){const w=el.offsetWidth,h=el.offsetHeight,W=document.documentElement.clientWidth,H=innerHeight;let l=x+16,t=y+14;if(l+w>W-8)l=x-w-16;if(l<8)l=Math.max(8,W-w-8);if(t+h>H-8)t=Math.max(8,H-h-8);el.style.left=l+'px';el.style.top=t+'px'}
function put(q){if(!q){el.hidden=true;return}el.firstChild.innerHTML=q.html;el.hidden=false;el.firstChild.scrollTop=0;place(q.x,q.y)}
const foot=()=>{el.lastChild.textContent=pin?'Tap outside to close':lock?'Locked. Release Alt to let go':'Hold Alt to lock this box';el.classList.toggle('lock',lock||pin)};
function show(html,x,y){if(!html)return hide();want={html,x,y};if(lock||pin)return;put(want);foot()}
function hide(){want=null;if(lock||pin)return;if(el)el.hidden=true}
function setLock(v){if(v===lock||v&&!vis())return;lock=v;foot();if(!v&&!pin){put(want);const f=free;f?.()}}
// Shows a gem's card, and fills it in once the text has arrived.
function gem(t,p){const h=Skill.gem(t.dataset);show(h,...p);Skill.gems().then(()=>{const n=Skill.gem(t.dataset);if(n!==h&&want?.html===h){want.html=n;if(vis()&&(!lock||pin))put(want)}})}
function init(){el=document.createElement('div');el.id='tip';el.hidden=true;el.setAttribute('role','tooltip');el.innerHTML='<div class="tb0"></div><div class="tf"></div>';document.body.append(el);
 addEventListener('keydown',e=>{if(e.key==='Alt'){if(vis())e.preventDefault();setLock(true)}else if(e.key==='Escape'){pin=false;lock=false;want=null;el.hidden=true}});
 addEventListener('keyup',e=>{if(e.key==='Alt'){e.preventDefault();setLock(false)}});addEventListener('blur',()=>setLock(false));
 // Mouse events carry the Alt state too, so the lock works even before the page has keyboard focus.
 addEventListener('pointermove',e=>{if(e.pointerType==='mouse')setLock(e.altKey)},true);
 const at=(t,e)=>{const r=t.getBoundingClientRect();return e.clientX?[e.clientX,e.clientY]:[r.left,r.bottom]};
 document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const t=e.target.closest?.('[data-skill],[data-gem]');if(!t||t.contains(e.relatedTarget))return;if(t.dataset.gem==null)show(Skill.card(t.dataset.skill),...at(t,e));else gem(t,at(t,e))});
 document.addEventListener('pointerout',e=>{const t=e.target.closest?.('[data-skill],[data-gem]');if(t&&e.pointerType==='mouse'&&!t.contains(e.relatedTarget))hide()});
 document.addEventListener('click',e=>{if(el.contains(e.target))return;const t=e.target.closest?.('button[data-skill],button.gmn');if(pin){pin=false;want=null;put(null)}if(t){e.stopPropagation();if(t.dataset.skill)show(Skill.card(t.dataset.skill),...at(t,e));else gem(t.closest('[data-gem]'),at(t,e));pin=true;foot()}},true)}
return{init,show,hide,locked:()=>lock||pin,onfree:f=>free=f}})();
