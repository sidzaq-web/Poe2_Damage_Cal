// Skill cards for every "Grants Skill" line, and the hover box that can be locked with Alt.
globalThis.Skill=(()=>{
let S=null;const RX=/Grants Skill: (?:Level (?:\(([\d.]+)-([\d.]+)\)|([\d.]+)) )?(.+)$/i,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
async function load(){if(S)return S;const r=await fetch('skills.json');if(!r.ok)throw Error('Could not load the skill descriptions. Reload the page and try again.');const m=new Map();for(const x of await r.json())m.set(x.n.toLowerCase(),x);return S=m}
const read=l=>{const m=String(l).match(RX);return m?{name:m[4].trim(),lv:Math.floor(+m[3]||(+m[1]+ +m[2])/2||0)}:null};
function card(l){const q=read(l);if(!q)return'';const s=S?.get(q.name.toLowerCase());if(!s)return`<div class="skc"><b>${esc(q.name)}</b><p>No description is available for this skill yet.</p></div>`;
 const ks=Object.keys(s.L).map(Number).sort((a,b)=>a-b),want=q.lv||20,k=ks.reduce((b,x)=>Math.abs(x-want)<Math.abs(b-want)?x:b,ks[0]),e=s.L[k]||{p:[]},f=[];
 if(e.co)f.push('Cost '+Object.entries(e.co).map(([a,b])=>b+' '+(a==='ES'?'Energy Shield':a)).join(', '));if(s.a)f.push('Uses your attack time');else if(s.ct)f.push(s.ct+'s cast time');if(e.cd)f.push(e.cd+'s cooldown'+(e.us>1?', '+e.us+' uses':''));
 return`<div class="skc"><b>${esc(s.n)}</b>${s.t?`<small>${esc(s.t)}</small>`:''}${f.length?`<small>${esc(f.join('. '))}</small>`:''}<p>${esc(s.d||'This skill has no description text.')}</p>${e.p.map(p=>`${p.l?`<h5>${esc(p.l)}</h5>`:''}<ul>${p.s.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('')}${e.p.length?`<small>Numbers are for skill level ${k}.</small>`:''}</div>`}
const has=l=>!!read(l),cards=L=>(L||[]).filter(has).map(card).join('');
// Marks the skill name inside a line so it can be hovered or tapped.
const mark=(l,plain)=>{const q=read(l);if(!q)return esc(l);const i=l.lastIndexOf(q.name),t=plain?'span':'button';return esc(l.slice(0,i))+`<${t} class="sk"${plain?'':' type="button"'} data-skill="${esc(l)}">${esc(q.name)}</${t}>`};
return{load,card,cards,mark,has}})();
globalThis.Tip=(()=>{
let el,lock=false,pin=false,want=null,free=null;
const vis=()=>el&&!el.hidden;
function place(x,y){const w=el.offsetWidth,h=el.offsetHeight,W=document.documentElement.clientWidth,H=innerHeight;let l=x+16,t=y+14;if(l+w>W-8)l=x-w-16;if(l<8)l=Math.max(8,W-w-8);if(t+h>H-8)t=Math.max(8,H-h-8);el.style.left=l+'px';el.style.top=t+'px'}
function put(q){if(!q){el.hidden=true;return}el.firstChild.innerHTML=q.html;el.hidden=false;el.firstChild.scrollTop=0;place(q.x,q.y)}
const foot=()=>{el.lastChild.textContent=pin?'Tap outside to close':lock?'Locked. Release Alt to let go':'Hold Alt to lock this box';el.classList.toggle('lock',lock||pin)};
function show(html,x,y){if(!html)return hide();want={html,x,y};if(lock||pin)return;put(want);foot()}
function hide(){want=null;if(lock||pin)return;if(el)el.hidden=true}
function setLock(v){if(v===lock||v&&!vis())return;lock=v;foot();if(!v&&!pin){put(want);const f=free;f?.()}}
function init(){el=document.createElement('div');el.id='tip';el.hidden=true;el.setAttribute('role','tooltip');el.innerHTML='<div class="tb0"></div><div class="tf"></div>';document.body.append(el);
 addEventListener('keydown',e=>{if(e.key==='Alt'){if(vis())e.preventDefault();setLock(true)}else if(e.key==='Escape'){pin=false;lock=false;want=null;el.hidden=true}});
 addEventListener('keyup',e=>{if(e.key==='Alt'){e.preventDefault();setLock(false)}});addEventListener('blur',()=>setLock(false));
 // Mouse events carry the Alt state too, so the lock works even before the page has keyboard focus.
 addEventListener('pointermove',e=>{if(e.pointerType==='mouse')setLock(e.altKey)},true);
 const at=(t,e)=>{const r=t.getBoundingClientRect();return e.clientX?[e.clientX,e.clientY]:[r.left,r.bottom]};
 document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const t=e.target.closest?.('[data-skill]');if(t)show(Skill.card(t.dataset.skill),...at(t,e))});
 document.addEventListener('pointerout',e=>{const t=e.target.closest?.('[data-skill]');if(t&&e.pointerType==='mouse'&&!t.contains(e.relatedTarget))hide()});
 document.addEventListener('click',e=>{if(el.contains(e.target))return;const t=e.target.closest?.('button[data-skill]');if(pin){pin=false;want=null;put(null)}if(t){e.stopPropagation();show(Skill.card(t.dataset.skill),...at(t,e));pin=true;foot()}},true)}
return{init,show,hide,locked:()=>lock||pin,onfree:f=>free=f}})();
