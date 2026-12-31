// Reads a Path of Building 2 export code. Game data (data.json) comes from Path of Building Community (MIT licence).
globalThis.PoB=(()=>{
const T=['Physical','Fire','Cold','Lightning','Chaos'],z=()=>[0,0,0,0,0],num=x=>{x=parseFloat(x);return isFinite(x)?x:0};
let D=null,BF=null,RQ=null,SP=null;
async function data(){if(D)return D;const r=await fetch('data.json'),q=await fetch('buffs.json'),rq=await fetch('req.json');if(!rq.ok)throw Error('Could not load the requirement list. Reload the page and try again.');RQ=await rq.json();const sp=await fetch('supports.json');if(!sp.ok)throw Error('Could not load the support gem list. Reload the page and try again.');{const d=await sp.json();SP={...d,s:d.s.map(([n,id,g,v,c,f,l,t,z])=>({n,id,g:'Metadata/Items/'+g,v,c,f,l,t,z}))};SP.id=new Map(SP.s.map(x=>[x.id,x]))}if(!q.ok)throw Error('Could not load the buff list. Reload the page and try again.');BF=new Map((await q.json()).map(b=>[b.n,b]));if(!r.ok)throw Error('Could not load the game data. Reload the page and try again.');
 const d={s:{},sn:{},u:{},un:{},b:[],n:{},m:[]};for(const x of await r.json()){if(x.k==='s'){d.s[x.id]=x;d.sn[x.n]??=x}else if(x.k==='u'){d.u[x.id]=x;d.un[x.n]??=x}else if(x.k==='b')d.b.push(x);else if(x.k==='m')d.m.push(x);else d.n[x.id]=x}
 d.b.sort((a,b)=>b.n.length-a.n.length);return D=d}
async function decode(t){t=t.trim();if(t.startsWith('<'))return t;
 if(/^https?:|pobb\.in|poe\.ninja|maxroll/i.test(t))throw Error(/poe\.ninja/i.test(t)?'That is a poe.ninja link. Open the character there, press Copy PoB code, then paste that code here.':'That is a link. Open it in Path of Building, then paste the export code itself.');
 let b;try{b=Uint8Array.from(atob(t.replace(/\s+/g,'').replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}catch{throw Error('That does not look like a Path of Building code. Copy the whole code and try again.')}
 try{return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).text()}catch{throw Error('The code is incomplete or damaged. Copy the whole code and try again.')}}
const kids=(e,n)=>e?[...e.children].filter(c=>c.tagName===n):[],one=(e,n)=>kids(e,n)[0],pick=(e,n,id)=>kids(e,n).find(x=>x.getAttribute('id')===id)||kids(e,n)[0];
// Where a modifier came from: rune, enchant, implicit, fractured, crafted or desecrated.
const kindOf=l=>/[{(]rune[})]/i.test(l)?'rune':(l.match(/[{(](implicit|rune|enchant|crafted|fractured|desecrated)[})]/i)||l.match(/^\{ (implicit|fractured|crafted|desecrated)/i)||[])[1]?.toLowerCase()||'';
function item(el){const at=['variant','variantAlt','variantAlt2','variantAlt3','variantAlt4','variantAlt5'].map(k=>el.getAttribute(k)).filter(Boolean),raw=[...el.childNodes].filter(n=>n.nodeType===3||n.nodeType===4).map(n=>n.nodeValue).join('').split('\n').map(s=>s.trim()).filter(Boolean),
 rg={};kids(el,'ModRange').forEach(m=>rg[m.getAttribute('id')]=num(m.getAttribute('range')));
 const it={name:'',base:'',q:0,lines:[],k:[],d:[0,0,0,0]},head=[];let mods=false,i=0,imp=0;
 for(let l of raw){const m=l.match(/^Quality: \+?(\d+)/);if(m)it.q=+m[1];const dm=l.match(/^(Armour|Evasion|Energy Shield|Runic Ward|Ward): (\d+)/);if(dm&&!mods)it.d[{Armour:0,Evasion:1,'Energy Shield':2}[dm[1]]??3]=+dm[2];if(/^Implicits:/.test(l)){mods=true;imp=+l.slice(10)||0;continue}
  if(!mods){const jr=l.match(/^Radius: ([A-Za-z ]+)/),jl=l.match(/^Limited to: (\d+)/);if(jr)it.rad=jr[1].trim();if(jl)it.lim=+jl[1];const z=l.match(/^Sockets: (.*)/),u=l.match(/^Rune: (.*)/);if(z)it.sk=(z[1].match(/S/g)||[]).length;if(u)(it.rn=it.rn||[]).push(u[1]==='None'?'':u[1]);const y=l.match(/^LevelReq: (\d+)/);if(y)it.rq=+y[1];if(/^Rarity:/i.test(l))it.rar=rarityOf(l)}
  if(!mods){if(!/^[A-Za-z][\w' ]*:/.test(l))head.push(l);continue}
  i++;const v=l.match(/\{variant:([\d,]+)\}/);if(v&&at.length&&!v[1].split(',').some(x=>at.includes(x)))continue;
  const kind=kindOf(l)||(i<=imp?'implicit':'');
  const r=l.match(/\{range:([\d.]+)\}/),k=r?+r[1]:rg[i]??.5;
  l=l.replace(/\{[^}]*\}/g,'').replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g,(_,a,b)=>{const x=+a+k*(b-a);return/\./.test(a+b)?x.toFixed(2):Math.round(x)});it.lines.push(l);it.k.push(kind)}
 it.name=head[0]||'';it.head=head.slice(0,3).join(' | ');return it}
const single=w=>w.toLowerCase().replace(/^quarterstaves$/,'quarterstaff').replace(/^staves$/,'staff').replace(/s$/,'');
// Every word must be a damage type or describe this skill. Returns the types, or null when the line is for something else.
function scope(txt,c){const ty=[];for(const w of txt.split(/[\s,]+/)){if(!w||/^(and|with|damage|hits?|skills?|for|weapons?|your|you|use|yourself|all|deal|inflict|modifiers)$/i.test(w))continue;
  const i=T.findIndex(t=>t.toLowerCase()===w.toLowerCase());if(i>=0)ty.push(String(i));else if(/^elemental$/i.test(w))ty.push('e');else if(!c.tags.has(single(w)))return null}return ty}
// For speed, crit and level lines a damage type means the skill itself must have that type.
const fits=(txt,c)=>{const y=scope(txt||'',c);return y&&y.every(t=>t==='e'?['fire','cold','lightning'].some(x=>c.tags.has(x)):c.tags.has(T[t].toLowerCase()))};
const SIT=/\b(if|while|when|whenever|per|against|during|recently|for each|for every|after|until|consum|chance to deal|instead|up to|on kill|nearby|further|within|every|first|last|enemies|that cost)\b/i;
// Situational wording, answered from the settings saved in the Path of Building code.
const COND=[[/ against (Chilled|Ignited|Burning|Shocked|Frozen|Bleeding|Poisoned|Blinded|Maimed|Hindered|Pinned|Dazed|Electrocuted) Enemies$/i,(c,m)=>c.foe(m[1]==='Burning'?'Ignited':m[1])],[/ against (?:Rare (?:or|and) Unique|Unique) Enemies$/i,c=>c.cfg.enemyIsBoss!=='None'],[/ against Enemies affected by (Elemental )?Ailments$/i,c=>c.ele>0],[/ against Enemies (?:that are )?on Low Life$/i,c=>c.cfg.conditionEnemyLowLife],[/ against Enemies with Fully Broken Armour$/i,c=>c.cfg.conditionEnemyArmourBroken],
 [/ while (?:you are )?(moving|shapeshifted|surrounded)$/i,(c,m)=>c.me(m[1])],[/ (?:while|when) on (Full|Low) Life$/i,(c,m)=>c.me(m[1]+'Life')],[/ if you've dealt a Critical Hit Recently$/i,c=>c.me('CritRecently')],[/ if you(?:'ve| have) Killed(?: an Enemy)? Recently$/i,c=>c.me('KilledRecently')],[/ if you've been Hit Recently$/i,c=>c.me('BeenHitRecently')],[/ if you have consumed an Elemental Infusion Recently$/i,c=>c.me('InfusionConsumedRecently')],[/ if you have used a skill from Ready Stance Recently$/i,c=>c.me('UsedSkillFromReadyStanceRecently')],
 [/ while (?:a |a single )?(?:Rare or )?Unique Enemy is in your Presence$/i,c=>c.cfg.enemyIsBoss!=='None'],[/ if you've (Chilled|Shocked|Ignited|Frozen|Pinned|Stunned) an Enemy Recently$/i,(c,m)=>c.me(m[1]+'EnemyRecently')],[/ if you haven't dealt a Critical Hit Recently$/i,c=>!c.me('CritRecently')],[/ while not on Low Mana$/i,()=>true],[/ against Enemies further than ([\d.]+)m$/i,(c,m)=>c.far>+m[1]],[/ against Enemies within ([\d.]+)m$/i,(c,m)=>c.far<=+m[1]],
 [/ while affected by a Herald$/i,c=>[...c.gems].some(g=>/^Herald of/.test(g))],[/ while affected by (Herald of \w+)$/i,(c,m)=>c.gems.has(m[1])],[/ while (?:wielding|holding) a (Martial Weapon|Shield)$/i,(c,m)=>/martial/i.test(m[1])?c.tags.has('martial'):c.shield],[/ while Dual Wielding$/i,c=>c.dual],[/ if you've consumed an? (Frenzy|Power|Endurance) Charge in the past 8 seconds$/i,(c,m)=>c.cfg['use'+m[1]+'Charges']&&c.cfg['conditionConsumed'+m[1]+'Charge']]];
const settle=(l,c)=>{for(const[r,f]of COND){const m=l.match(r);if(m&&f(c,m))return settle(l.replace(r,''),c)}return l};
// Splits "10% increased Damage against Bleeding Enemies" into the bonus and its condition.
const tidy=t=>t.replace(/enemies that are on/i,'Enemies on').replace(/^when on /i,'while on ').replace(/rare and unique/i,'Rare or Unique').replace(/ targets$/i,' Enemies').replace(/\benemies\b/,'Enemies').replace(/\s+/g,' ').trim();
function clauseOf(l){let m;l=l.split('\n')[0];if(m=l.match(/^(Empowered|Ancestrally Boosted) Attacks (deal|Gain) (.+)$/i))return{core:/deal/i.test(m[2])?'Attacks deal '+m[3]:'Gain '+m[3]+' with Attacks',key:'with '+m[1]+' Attacks'};
 if(m=l.match(/^(.*?) (?:per|for each|for every) (.+?)(?:,? up to (?:a maximum of )?([\d.]+)%)?$/i))return{core:m[1],key:/elemental ailment/i.test(m[2])?'for each type of Elemental Ailment on Enemy':'per '+tidy(m[2]),n:1,cap:m[3]?+m[3]:0,unit:m[2]};
 if(m=l.match(/^(.*?),? ((?:if|while|when|against|during) .+)$/i))return{core:m[1],key:tidy(m[2])};return null}
const KN={mana:'Mana',life:'Life','energy shield':'EnergyShield',strength:'Str',dexterity:'Dex',intelligence:'Int'};
// Lines that scale with a stat read it from the character as it is now, with the gear and passives on screen.
const AK=['Str','Dex','Int'],byAttr=(u,st)=>{const m=u.match(/^(\d+) of your (lowest|highest) Attribute$/i);if(!m||AK.some(k=>st[k]==null))return null;const v=AK.map(k=>st[k]),x=Math[/low/i.test(m[2])?'min':'max'](...v);return{fixed:1,def:Math.floor(x/m[1]),auto:`Your ${m[2].toLowerCase()} attribute is ${AN[v.indexOf(x)]}, ${x}`}};
function resolve(C,c){let m;const st=c.st||{};if(C.n){const u=C.unit,ba=byAttr(u,st);if(ba)return ba;if(m=u.match(/^(\d+) (?:maximum )?(Mana|Life|Energy Shield|Strength|Dexterity|Intelligence)$/i))return{fixed:1,def:Math.floor((st[KN[m[2].toLowerCase()]]||0)/m[1]),auto:`You have ${Math.round(st[KN[m[2].toLowerCase()]]||0).toLocaleString('en-US')} ${m[2]}`};
  if(/elemental ailment/i.test(u))return{def:c.ele,max:3};if(m=u.match(/^(Power|Frenzy|Endurance) Charge$/i))return{def:st[m[1]+'Charges']||0,max:st[m[1]+'ChargesMax']||3};const v=+(C.core.match(/[\d.]+/)||[1])[0];return{def:0,max:C.cap?Math.ceil(C.cap/v):1,open:!C.cap}}
 const on=settle('x '+C.key,c)==='x';return{fixed:/wielding|holding a shield/i.test(C.key)||!on&&/^while affected by (a Herald|Herald of)/i.test(C.key),def:settle('x '+C.key,c)==='x'?1:0,max:1}}
// Items that make a state count as true, such as Coward's Legacy. Locked states are always on; "free" sides can be true together with their opposite.
const states=(lines,c)=>lines.forEach(([l,s])=>{if(/^You count as on Low Life$/i.test(l)){c.locks['while on Low Life']=s;c.free.me=1}else if(/^You (?:count as|are considered) on Low Life (?:while at \d+% of maximum Mana|if you reached)/i.test(l))c.free.me=1;
 else if(/^Enemies in your Presence count as being on Low Life$/i.test(l)){c.free.foe=1;c.foeLow=1}else if(/^Targets you Fully Armour Break count as on Full Life$/i.test(l))c.free.foe=1;else if(/^All Attacks count as Empowered Attacks$/i.test(l)&&c.atk)c.locks['with Empowered Attacks']=s});
function gate(C,l,c,S,src,run){const r=resolve(C,c),lock=c.locks[C.key];if(lock)r.def=1;else if(c.foeLow&&/^against Enemies on Low Life$/i.test(C.key))r.def=1;const t=run(C.core,c.blank());if(t!==1)return t===2?2:0;const v=r.auto?c.force?.[C.key]??r.def:r.fixed||lock?r.def:c.force?.[C.key]??r.def;if(!r.fixed||r.auto&&r.def>0)c.seen.push({auto:r.auto||'',key:C.key,line:l.replace(/\n/g,' '),src,def:r.def,val:v,max:Math.max(r.max,1),count:!!C.n,open:!!r.open,lock:lock||'',free:{...c.free}});if(!v)return r.fixed?2:3;
 let core=C.core;if(C.n)core=core.replace(/[\d.]+/,x=>+(C.cap?Math.min(C.cap,x*v):x*v).toFixed(3));return run(core,S)}
function apply(l,c,S,src){const C=!/^Attacks with this Weapon Gain/i.test(l)&&clauseOf(l);return C?gate(C,l,c,S,src,(x,t)=>applyCore(x,c,t,src)):applyCore(l,c,S,src)}
function applyCore(l,c,S,src){let m;
 if(m=l.match(/^Deal no (Non-)?(Physical|Fire|Cold|Lightning|Chaos|Elemental) Damage$/i)){const h=T.map((t,i)=>t.toLowerCase()===m[2].toLowerCase()||i>0&&i<4&&/elemental/i.test(m[2]));h.forEach((x,i)=>{if(x!==!!m[1])S.more.push({n:src.slice(0,40)+', no '+T[i].toLowerCase(),p:-100,t:String(i)})});return 1}
 if(m=l.match(/^Enemies take ([\d.]+)% increased Damage$/i)){S.taken+=+m[1];return 1}
 if(c.pspd&&(m=l.match(/^([\d.]+)% (increased|reduced) Projectile Speed$/i))){S.inc+=m[2]==='reduced'?-m[1]:+m[1];return 1}
 if(m=l.match(/^Targets can be affected by \+(\d+) of your Poisons at the same time$/i)){S.poS+=+m[1];return 1}
 if(/minion|allies|companion|thorns|totem/i.test(l))return 0;
 if(!/damage|speed|critical|penetrat|magnitude|inflict bleed|to poison|as extra/i.test(l)||/movement speed|damage taken|leech|recoup|stun|flask|charm|curse|warcry/i.test(l))return 0;
 if(m=l.match(/^Projectiles deal ([\d.]+)% more Hit damage to targets in the first 3.5 metres of their movement, scaling (up|down).*?(?:reach ([\d.]+)%)/i)){if(!c.tags.has('projectile'))return 0;const d=(+(c.cfg.enemyDistance??20))/10,k=Math.min(1,Math.max(0,(d-3.5)/3.5)),p=+m[1]+(m[3]-m[1])*k;if(p)S.more.push({n:src.slice(0,40),p:+p.toFixed(1),t:'a'});return 1}
 if(SIT.test(l)&&!/^Attacks with this Weapon Gain [\d.]+% of Physical/i.test(l))return 2;
 if(m=l.match(/^(.+?) deal ([\d.]+% (?:increased|reduced|more|less)) (.*Damage(?: with Hits)?)$/i)){if(!fits(m[1],c))return 0;l=m[2]+' '+m[3]}
 l=l.replace(/ (Ignite|Bleeding|Poison) Magnitude$/i,' Magnitude of $1 you inflict');
 if(m=l.match(/^Adds ([\d.]+) to ([\d.]+) (\w+) Damage(?: to (.+))?$/i)){const i=T.indexOf(m[3]);if(i<0)return 2;if(m[4]&&!m[4].split(/ and |, /).some(x=>scope(x,c)))return 0;S.a0[i]+=+m[1];S.a1[i]+=+m[2];return 1}
 if(m=l.match(/^(?:Gain|Deal|\w+ Gain)? ?([\d.]+)% of (.*?)Damage (?:gained )?as Extra (\w+) Damage(?: with (.+))?$/i)){const t=T.indexOf(m[3]);if(t<0||m[4]&&!scope(m[4],c))return t<0?2:0;const y=scope(m[2],c);if(!y)return 0;(y.length?y:['a']).forEach(f=>S.gain.push({p:+m[1],f,t}));return 1}
 if(m=l.match(/^([\d.]+)% of (.*?)Damage Converted to (\w+) Damage$/i)){const t=T.indexOf(m[3]),y=scope(m[2],c);if(t<0)return 2;if(!y)return 0;(y.length?y:['a']).forEach(f=>S.conv2.push({p:+m[1],f,t}));return 1}
 if(m=l.match(/^(?:Attacks|Hits) with this Weapon Penetrate ([\d.]+)% (\w+) Resistances?$/i)){if(!c.atk)return 0;const i=T.findIndex(t=>t.toLowerCase()===m[2].toLowerCase());if(/elemental/i.test(m[2]))[1,2,3].forEach(k=>S.pen[k]+=+m[1]);else if(i>0)S.pen[i]+=+m[1];else return 2;return 1}
 if(m=l.match(/^Attacks with this Weapon Gain ([\d.]+)% of Physical Damage as Extra Damage of each Element$/i)){if(!c.atk)return 0;[1,2,3].forEach(t=>S.gain.push({p:+m[1],f:0,t}));return 1}
 if(m=l.match(/^(.*?)Damage(?: with (.+?))? Penetrates ([\d.]+)% (?:of )?(?:Enemy )?(\w+) Resistances?$/i)){if(m[2]&&!scope(m[2],c)||!scope(m[1],c))return 0;const i=T.indexOf(m[4]);if(/elemental/i.test(m[4]))[1,2,3].forEach(k=>S.pen[k]+=+m[3]);else if(i>0)S.pen[i]+=+m[3];else return 2;return 1}
 if(m=l.match(/^\+?([\d.]+)% to (.*?)Critical (Hit Chance|Damage Bonus)(.*)$/i)){if(!fits(m[2]+m[4],c))return 0;S[/chance/i.test(m[3])?'cc':'cdA']+=+m[1];return 1}
 if(m=l.match(/^([\d.]+)% chance to (?:inflict )?(Bleed\w*|Poison)( on Hit)?(?: with (.+))?$/i)){if(m[4]&&!scope(m[4],c))return 0;S[/bleed/i.test(m[2])?'bl':'po']+=+m[1];return 1}
 if(m=l.match(/^([\d.]+)% (increased|reduced|more|less) (.+)$/i)){const more=/more|less/i.test(m[2]),p=/reduced|less/i.test(m[2])?-m[1]:+m[1],s=m[3];let g;
  if(g=s.match(/^(Attack and Cast|Attack|Cast|Skill) Speed(?: (?:with|for) (.+))?$/i)){if(!fits(g[2],c))return 0;if(/^attack$/i.test(g[1])&&!c.atk||/^cast$/i.test(g[1])&&c.atk)return 0;if(more)S.spdM=((1+S.spdM/100)*(1+p/100)-1)*100;else S.spd+=p;return 1}
  if(g=s.match(/^(.*?)Critical (?:Hit )?(.*?)(Chance|Damage Bonus)(?: (?:with|for|of) (.+))?$/i)){if(!fits([g[1],g[2],g[4]||''].join(' '),c))return 0;if(more)return 2;S[/chance/i.test(g[3])?'ccI':'cdI']+=p;return 1}
  if(g=s.match(/^Magnitude of (.+?) (?:you )?inflict(?:ed)?(?: with (.+))?$/i)){if(g[2]&&!scope(g[2],c))return 0;const a=g[1];if(/non-damaging/i.test(a))return 0;let ok=0;[['ig',/ignite/i],['bl',/bleed/i],['po',/poison/i]].forEach(([k,r])=>{if(r.test(a)||/^(damaging )?ailments$/i.test(a)){S[k+'M']+=p;ok=1}});return ok}
  if(g=s.match(/^(.*?)Damage(?: (?:with|for) (.+))?$/i)){const a=scope(g[1],c),b=scope(g[2]||'',c);if(!a||!b)return 0;const y=[...a,...b];if(more)(y.length?y:['a']).forEach(t=>S.more.push({n:src.slice(0,40),p,t}));else if(!y.length)S.inc+=p;else y.forEach(t=>t==='e'?S.incE+=p:S.inct[t]+=p);return 1}
  return 0}
 if(m=l.match(/^Attacks with this Weapon Gain ([\d.]+)% of Physical damage as extra damage of each Element$/i)){if(c.atk)[1,2,3].forEach(t=>S.gain.push({p:+m[1],f:'0',t}));return 1}
 return 0}
const LOCAL=/^(Adds [\d.]+ to [\d.]+ \w+ Damage|[\d.]+% (increased|reduced) (Physical Damage|Attack Speed|Critical Hit Chance|Elemental Damage with this weapon)|\+?[\d.]+% to Critical (Hit Chance|Damage Bonus))$/i;
function weapon(it){const b=D.b.find(x=>it.head.includes(x.n));if(!b)return null;
 if(it.w){let cd=0;it.lines.forEach(l=>{const m=l.match(/^\+?([\d.]+)% to Critical Damage Bonus$/i);if(m)cd+=+m[1]});return{b,min:it.w.map(x=>x[0]),max:it.w.map(x=>x[1]),cc:it.c,r:it.r,cd}}const w={b,min:b.d.map(x=>x[0]),max:b.d.map(x=>x[1]),cc:b.c,r:b.r,cd:0};let pi=0,as=0,ci=0;
 for(const l of it.lines){let m;if(!LOCAL.test(l))continue;if(m=l.match(/^Adds ([\d.]+) to ([\d.]+) (\w+)/)){const i=T.indexOf(m[3]);if(i>=0){w.min[i]+=+m[1];w.max[i]+=+m[2]}}
  else if(m=l.match(/^([\d.]+)% (increased|reduced) (\w+)/)){const v=m[2]==='reduced'?-m[1]:+m[1];if(m[3]==='Physical')pi+=v;else if(m[3]==='Attack')as+=v;else if(m[3]==='Critical')ci+=v}
  else if(m=l.match(/^\+?([\d.]+)% to Critical (\w+)/))w[m[2]==='Hit'?'cc':'cd']+=+m[1]}
 const k=(1+pi/100)*(1+it.q/100);w.min[0]=Math.round(w.min[0]*k);w.max[0]=Math.round(w.max[0]*k);w.cc*=1+ci/100;w.r=Math.round(w.r*(1+as/100)*100)/100;return w}
const WSLOT=/^(Weapon [12])( Swap| Set 3)?$/,SUF={1:'',2:' Swap',3:' Set 3'},SETOF={undefined:'1',' Swap':'2',' Set 3':'3'};
// Passives that only work with another weapon set.
const skipOf=(wsn,view)=>new Set(Object.keys(wsn||{}).filter(x=>wsn[x]!==view));
// ---- Support gems ----
// ge says which supports each edited skill group has: {group number: [support ids]}. The gems you keep stay as they were.
const isSup=x=>SP.id.has(x.getAttribute('skillId'))||/^Support/.test(x.getAttribute('skillId')||'')||/\/SupportGem/.test(x.getAttribute('gemId')||''),isOn=x=>x.getAttribute('enabled')!=='false';
function groupsOf(R){const K=one(R,'Skills');return kids(pick(K,'SkillSet',K?.getAttribute('activeSkillSet')??'')||K,'Skill').filter(g=>g.getAttribute('removed')!=='true')}
function swapSup(groups,ge){groups.forEach((g,i)=>{const want=ge[i+1];if(!want)return;const left=[...want];let j=0;for(const x of[...g.children].filter(x=>x.tagName==='Gem'&&isOn(x))){x.setAttribute('data-j',j++);if(!isSup(x))continue;const k=left.indexOf(x.getAttribute('skillId'));if(k<0)x.remove();else left.splice(k,1)}
 for(const id of left){const u=SP.id.get(id);if(!u)continue;const x=g.ownerDocument.createElement('Gem');for(const[k,v]of Object.entries({nameSpec:u.n,skillId:id,gemId:u.g,variantId:u.v,level:1,quality:0,enabled:'true',enableGlobal1:'true',enableGlobal2:'true',count:1,'data-j':'s'+id}))x.setAttribute(k,v);g.append(x)}})}
const supOf=id=>SP?.id.get(id);
// Supports that can go on a skill, by its id. Worked out with Path of Building's own rules.
function supFor(id){const m=SP?.m[SP.c[id]];if(!m)return[];const b=atob(m);return SP.s.filter((_,i)=>b.charCodeAt(i>>3)>>7-(i&7)&1)}
async function parse(code){await Promise.all([data(),tree()]);const src=await decode(code),doc=new DOMParser().parseFromString(src,'text/xml'),R=doc.documentElement;
 if(R.tagName==='PathOfBuilding')throw Error('That code is from the Path of Exile 1 version of Path of Building.');if(R.tagName!=='PathOfBuilding2')throw Error('That is not a Path of Building 2 build.');
 const B=one(R,'Build'),A=(e,k)=>e?.getAttribute(k)??'',o={cls:A(B,'className'),asc:A(B,'ascendClassName'),lvl:A(B,'level'),st:{},items:[],skills:[],gems:new Set(),nodes:[],cfg:{},warn:[],src};
 kids(B,'PlayerStat').forEach(s=>o.st[A(s,'stat')]??=num(A(s,'value')));
 const I=one(R,'Items'),map={};kids(I,'Item').forEach(e=>map[A(e,'id')]=e),item1=k=>({...item(map[k]),x:k});const set=pick(I,'ItemSet',A(I,'activeItemSet')),wsA=A(set,'weaponSet')||'1';
 const Sk=one(R,'Skills'),ss=pick(Sk,'SkillSet',A(Sk,'activeSkillSet')),main=+A(B,'mainSocketGroup')||1,groups=groupsOf(R);
 // The weapon sets a skill group works in. Skills granted by a weapon only work in that weapon's set.
 const inSets=g=>{const m=A(g,'slot').match(WSLOT);if(m&&/^(Item:|Default Attack)/.test(A(g,'source')))return[SETOF[m[2]]];const L=['1','2','3'].filter(n=>A(g,'set'+n)!=='false');return L.length?L:['1','2','3']};
 const mg=groups[main-1]?inSets(groups[main-1]):[wsA],ws=o.ws=mg.includes(wsA)?wsA:mg[0];o.sets={};for(const n of['1','2'])o.sets[n]={items:[]};
 const used=new Set();kids(set,'Slot').forEach(s=>{const n=A(s,'name'),e=map[A(s,'itemId')];if(!e||/Flask|Charm/.test(n)&&A(s,'active')!=='true'||/Flask|Charm/.test(n))return;const wm=n.match(WSLOT);used.add(A(s,'itemId'));if(wm){const k=SETOF[wm[2]];(o.sets[k]??={items:[]}).items.push({slot:wm[1],...item1(A(s,'itemId'))});return}o.items.push({slot:n,...item1(A(s,'itemId'))})});o.items.push(...(o.sets[ws]??={items:[]}).items);
 o.sp=()=>Object.keys(map).filter(k=>!used.has(k)).map(k=>({slot:'',...item1(k)}));
 const Tr=one(R,'Tree'),sp=kids(Tr,'Spec')[(+A(Tr,'activeSpec')||1)-1];if(sp){o.wsn={};const both=new Set();for(const n of['1','2','3'])A(one(sp,'WeaponSet'+n),'nodes').split(',').forEach(x=>{if(!x)return;if(o.wsn[x])both.add(x);o.wsn[x]=n});both.forEach(x=>delete o.wsn[x]);const skip=skipOf(o.wsn,ws);
  o.all=A(sp,'nodes').split(',').filter(Boolean);o.skip=skip;o.nodes=o.all.filter(x=>!skip.has(x));const at=one(one(sp,'Overrides'),'AttributeOverride');o.attr={};o.vars={};kids(one(sp,'Overrides'),'VariantOverride').forEach(x=>o.vars[A(x,'nodeId')]=+A(x,'effectId'));['str','dex','int'].forEach(k=>A(at,k+'Nodes').split(',').forEach(x=>{if(x)o.attr[x]=k}));kids(one(sp,'Sockets'),'Socket').forEach(s=>{const id=A(s,'itemId'),n=A(s,'nodeId');if(!map[id]||TR.has(n)&&!o.all.includes(n))return;used.add(id);const j={slot:'Jewel:'+n,node:n,...item1(id)};if(skip.has(n))(o.sets[o.wsn[n]]??={items:[]}).items.push(j);else o.items.push(j)});
  if(A(sp,'treeVersion')&&A(sp,'treeVersion')!=='1_0')o.warn.push('This build uses an older passive tree, so some passives may be read wrongly.')}
 o.spare=o.sp();delete o.sp;o.all??=[];o.skip??=new Set();o.wsn??={};o.attr??={};o.vars??={};
 const C=one(R,'Config'),cs=pick(C,'ConfigSet',A(C,'activeConfigSet'));[...kids(cs,'Placeholder'),...kids(cs,'Input')].forEach(e=>{const n=e.getAttribute('number'),b=e.getAttribute('boolean');o.cfg[A(e,'name')]=n!=null?num(n):b!=null?b==='true':A(e,'string')});
 // Reads the skill groups. Run again on a changed copy when supports are edited.
 const read=(groups,o)=>{let gi=0;o.bufs=[];o.rq=[];o.groups=[];o.skills=[];o.gems=new Set();
 groups.forEach(g=>{gi++;const sets=inSets(g);
  // The gem list as it is in the build. c is the gem colour: 1 strength, 2 dexterity, 3 intelligence, 0 none.
  {const src=A(g,'source'),L=kids(g,'Gem').filter(x=>A(x,'nameSpec')).map(x=>{const n=A(x,'nameSpec'),id=A(x,'skillId'),r=RQ.g[id],sup=!r&&!D.s[id]&&(!!RQ.s[n]||!!D.u[id]||/^Support/.test(id));return{n,id,sup,on:A(x,'enabled')!=='false',lv:Math.max(1,(+A(x,'level')||1)+(+A(x,'corruptLevel')||0)),q:+A(x,'quality')||0,c:sup?RQ.s[n]||0:r?r.indexOf(Math.max(...r))+1:0}});
   if(L.length&&src!=='Default Attack')o.groups.push({gi,gems:[...L.filter(x=>!x.sup),...L.filter(x=>x.sup)],sets,on:A(g,'enabled')!=='false',main:gi===main,item:/^Item:/.test(src)?A(g,'slot').replace(/ (Swap|Set 3)$/,''):'',node:(src.match(/^Tree:(\d+)/)||[])[1]||''})}const gems=kids(g,'Gem').filter(x=>A(x,'enabled')!=='false').map(x=>({id:A(x,'skillId'),n:A(x,'nameSpec'),rl:+A(x,'level')||1,lv:Math.max(1,(+A(x,'level')||1)+(+A(x,'corruptLevel')||0)),q:+A(x,'quality')||0,j:A(x,'data-j'),cor:A(x,'corrupted')==='true',set:+A(x,'statSetIndex')||1}));
  if(A(g,'enabled')!=='false')gems.forEach(x=>{const S=RQ.s[x.n];if(S&&!RQ.g[x.id])o.rq.push({s:S,slot:/^Item:/.test(A(g,'source'))&&!WSLOT.test(A(g,'slot'))?A(g,'slot'):''});else if(RQ.g[x.id]&&!A(g,'source'))o.rq.push({n:x.n,g:RQ.g[x.id],lv:x.rl,tg:(D.s[x.id]||D.sn[x.n])?.tg||BF.get(x.n)?.t||[]})});
  const sup=gems.filter(x=>D.u[x.id]||!D.s[x.id]&&D.un[x.n]).map(x=>D.u[x.id]||D.un[x.n]),act=gems.filter(x=>D.s[x.id]||D.sn[x.n]&&!D.un[x.n]);
  if(A(g,'enabled')!=='false')gems.forEach((x,j)=>{o.gems.add(x.n);if(BF.has(x.n))o.bufs.push({key:gi+':'+(x.j||j),n:x.n,q:x.q,by:BF.get(x.n).k==='support'?gems.find(y=>!RQ.s[y.n]&&!D.u[y.id])?.n||'':'',lv:x.lv,cor:x.cor,sup,sets,slot:/^Item:/.test(A(g,'source'))?A(g,'slot').replace(/ (Swap|Set 3)$/,''):''})});act.forEach((x,j)=>o.skills.push({...x,gi,sets,own:!A(g,'source'),d:D.s[x.id]||D.sn[x.n],sup,main:gi===main&&j===(TRIG[x.n]==='si'?+A(g,'mainActiveSkill')>2||act.length<2?0:-1:Math.max(0,(+A(g,'mainActiveSkill')||1)-1)),on:A(g,'enabled')!=='false',lab:A(g,'label')}))});o.skills.sort((a,b)=>b.main-a.main);return o};
 read(groups,o);
 o.org={bufs:o.bufs,rq:o.rq,groups:o.groups,skills:o.skills,gems:o.gems};
 o.regem=ge=>{if(!Object.keys(ge).length)return o.org;const L=groups.map((g,i)=>ge[i+1]?g.cloneNode(true):g);swapSup(L,ge);return read(L,{})};
 if(!o.skills.length)throw Error('No damage skill was found in this build. In Path of Building, add your main skill gem and export again.');
 return o}
// Levels a "+N to Level of ..." line gives this skill. Path of Building matches the words against the gem's own tags.
const LVL=/^\+(\d+) to Level of (all )?(.*?)\s*(?:Skills?(?: Gems?)?|Gems?)(?: with an? (Strength|Dexterity|Intelligence) requirement)?$/i;
function levelOf(l,k){const m=l.match(LVL);if(!m)return 0;const g=k.d.tg,el=['fire','cold','lightning'].some(x=>g.includes(x)),n=+m[1];if(m[4])return g.includes(m[4].toLowerCase())?n:0;if(!m[2])return m[3].toLowerCase()===k.d.n.toLowerCase()?n:0;
 return m[3].toLowerCase().split(/\s+/).filter(Boolean).every(w=>w==='elemental'?el:w==='corrupted'?k.cor:g.includes(w)||g.includes(single(w)))?n:0}
// Support gems that raise the level of the skill they support.
const SUPL={"Dialla's Desire":[1],'Fire Mastery':[1,'fire'],'Cold Mastery':[1,'cold'],'Lightning Mastery':[1,'lightning'],'Chaos Mastery':[1,'chaos'],'Physical Mastery':[1,'physical'],"Esh's Prowess":[1,'lightning'],'Minion Mastery':[1,'minion'],"Uhtred's Exodus":[3,0,1],"Uhtred's Omen":[2,0,2],"Uhtred's Augury":[2,0,3]},supLevel=(n,d,c)=>{const s=SUPL[n];return s&&(!s[1]||d.tg.includes(s[1]))&&(!s[2]||s[2]===c)?s[0]:0};
// Some items grant a keystone by naming it on a line of its own.
let KS=null;const keyst=l=>{if(!TR)return;if(!KS)KS=new Map([...TR].filter(([,n])=>n.k==='k').map(([id,n])=>[n.n,id]));return KS.get(l)};
const mirror=items=>items.map(k=>{const m=k.slot.match(/^Ring ([12])$/);if(!m||!k.lines.some(l=>/^Reflects opposite Ring/i.test(l)))return k;const b=items.find(i=>i.slot==='Ring '+(3-m[1]));return b?{...k,lines:b.lines}:k});
// ---- Cooldowns ----
// Supports that change a cooldown: added seconds, increased recovery, or a multiplier on recovery.
const CDX={Hourglass:['a',10],'Burst Nova':['a',4],"Breachlord's Amalgam":['a',6],"Zarokh's Revolt":['a',10],"Zarokh's Refrain":['a',5],"Hayoxi's Fulmination":['a',2],Excise:['a',8],Execrate:['a',8],Expanse:['a',8],'Cooldown Recovery I':['i',30],'Cooldown Recovery II':['i',40],"Atziri's Impatience":['i',100],'Second Wind I':['m',.5],'Second Wind II':['m',.6],'Second Wind III':['m',.6],"Uhtred's Constellation":['m',.5]};
function coolOf(d,sup,lines,lv){let b=(Array.isArray(d.cd)?d.cd[Math.min(40,lv)-1]:d.cd)||0,i=0,m=1;sup.forEach(u=>{const x=CDX[u.n];if(x)x[0]==='a'?b+=x[1]:x[0]==='i'?i+=x[1]:m*=x[1]});if(!b)return 0;lines.forEach(([l])=>{const x=l.match(CDL);if(x)i+=x[2].toLowerCase()==='reduced'?-x[1]:+x[1]});return Math.ceil(b/Math.max(.05,(1+i/100)*m)/.033-1e-6)*.033}
// ---- Skills that go off when you are hit ----
// Shadow Illusion explodes each time you are hit while sprinting. Queen's Procession hits you, and enemies, every 0.3 seconds.
// Cooldown recovery shortens that, and the game rounds it up to whole ticks, 30 per second.
const TRIG={'Shadow Illusion':'si',"Queen's Procession":'qp'},TICK=1/30,CDS={'Cooldown Recovery I':30,'Cooldown Recovery II':40,"Atziri's Impatience":100},CDL=/^([\d.]+)% (increased|reduced) Cooldown Recovery Rate$/i;
function hitRate(o,lines){const g=(o.groups||[]).find(g=>g.on&&g.gems.some(x=>x.on&&x.n==="Queen's Procession")&&(!g.node||!TR?.has(g.node)||o.nodes.includes(g.node)));let cd=0;const from=[],add=(v,s)=>{if(v){cd+=v;from.push([v,s])}};
 lines.forEach(([l,s])=>{const m=l.match(CDL);if(m)add(m[2].toLowerCase()==='reduced'?-m[1]:+m[1],s)});if(g)g.gems.forEach(x=>{if(x.on&&x.sup&&CDS[x.n])add(CDS[x.n],x.n);else if(x.n==="Queen's Procession"&&x.q)add(x.q/2,'gem quality')});
 const ticks=Math.max(1,Math.ceil(.3/Math.max(.05,1+cd/100)/TICK-1e-6)),calc=g?1/(ticks*TICK):1,next=g&&ticks>1?{cd:Math.ceil((.3/((ticks-1)*TICK)-1)*100-1e-6),rate:1/((ticks-1)*TICK)}:null;return{auto:!!g,cd,from,every:ticks*TICK,calc,next,mine:o.trg>0,rate:o.trg>0?+o.trg:calc}}
// ---- Requirements ----
// What the skill, its supports and every item need, against the attributes and weapon the character has.
const AN=['Strength','Dexterity','Intelligence'],RQL=/requirement/i,GLV=[0,3,6,10,14,18,22,26,31,36,41,46,52,58,64,66,72,78,84,90],gemLv=l=>GLV[Math.min(20,Math.max(1,l))-1],gemReq=(lv,m)=>{if(!m)return 0;const r=Math.round((5+(gemLv(lv)-3)*1.7)*(m/100)**.9)+4;return r<8?0:r};
// A skill granted by an item works at the highest level your own level and attributes allow.
const grantLv=(id,max,lvl,attr)=>{const m=RQ.g[id]||[0,0,0];for(let l=Math.min(max,40);l>1;l--)if(gemLv(l)<=lvl&&m.every((x,i)=>attr?.[i]==null||gemReq(l,x)<=attr[i]))return l;return 1};
function itemReq(it){const c=catOf(it),b=c&&RQ.b[c.n];let r=b?[...b]:[0,0,0],inc=[0,0,0],add=[0,0,0],cv=null;for(const l of it.lines){let m;if(!RQL.test(l))continue;if(/^Has no Attribute Requirements$/i.test(l))return[0,0,0];
  if(m=l.match(/^([\d.]+)% (increased|reduced) (Attribute|Strength|Dexterity|Intelligence) Requirements?$/i)){const v=/red/i.test(m[2])?-m[1]:+m[1];AN.forEach((n,i)=>{if(/^a/i.test(m[3])||n.toLowerCase()===m[3].toLowerCase())inc[i]+=v})}
  else if(m=l.match(/^([+-]\d+) (Strength|Dexterity|Intelligence) Requirement$/i))add[AN.findIndex(n=>n.toLowerCase()===m[2].toLowerCase())]+=+m[1];
  else if(m=l.match(/^Convert (\d+)% of Requirements to (Strength|Dexterity|Intelligence)$/i))(cv??=[0,0,0])[AN.findIndex(n=>n.toLowerCase()===m[2].toLowerCase())]+=m[1]/100}
 if(cv){const t=r[0]+r[1]+r[2],k=cv[0]+cv[1]+cv[2];r=r.map((x,i)=>cv[i]*(t-x)+x*(1-(k-cv[i])))}return r.map((x,i)=>Math.floor((x+add[i])*(1+inc[i]/100)+1e-6))}
const SH=/^(?:Targe|Buckler|Tower Shield|Crest Shield|Focus)$/,an=w=>(/^[aeiou]/i.test(w)?'an ':'a ')+w,WL=wt=>wt.filter(x=>x!=='None');
function needs(o,ix,items,nodes,attr){if(!RQ||!attr)return null;const k=o.skills[ix],lvl=+o.lvl||100,G=[1,1,1],f={},stop=[],bad=[],need=[0,0,0],L=[];// G: multipliers for gems, items and weapons
 let gi=0,wi=0,qi=0;const read=l=>{if(!RQL.test(l))return;let m;if(m=l.match(/^Equipment and Skill Gems have ([\d.]+)% (increased|reduced) Attribute Requirements$/i))gi+=/red/i.test(m[2])?-m[1]:+m[1];else if(m=l.match(/^Martial Weapons have ([\d.]+)% (increased|reduced) Attribute Requirements$/i))wi+=/red/i.test(m[2])?-m[1]:+m[1];else if(/^Skill Gems have no Attribute Requirements$/i.test(l))f.gem0=1;else if(/^Triple Attribute requirements of Martial Weapons$/i.test(l))f.tri=1;else if(/^Attribute Requirements of Gems can be satisi?fied by your highest Attribute$/i.test(l))f.hi=1;else if(/^Ignore Strength Requirements of main hand Weapon$/i.test(l))f.mh=1;else if(/^Ignore Attribute Requirements to equip Gloves$/i.test(l))f.gl=1;else if(/^Strength can satisfy other Attribute Requirements of Melee/i.test(l))f.mel=1};
 items.forEach(i=>i.lines.forEach(read));if(TR)nodes.forEach(x=>{const n=TR.get(x);if(n&&n.k!=='a')nodeInfo(o,x).s.forEach(read)});
 const mg=f.gem0?0:1+gi/100,mi=1+gi/100,mw=(1+(gi+wi)/100)*(f.tri?3:1),hi=Math.max(...attr.map(x=>x||0));
 const test=(n,r,kind,h)=>{const miss=[];r.forEach((x,i)=>{if(!(x>0))return;need[i]=Math.max(need[i],x);const have=attr[i]==null?1e9:h==='hi'?hi:h==='str'&&i?Math.max(attr[i],attr[0]||0):attr[i];if(x>have)miss.push({a:AN[i],need:x,have,by:x-have})});L.push({n,r,kind});return miss};
 const say=(n,M)=>M.map(m=>`${n} ${/gems together$/.test(n)?'need':'needs'} ${m.need} ${m.a}, you have ${m.have} (${m.by} short).`);
 // The skill gem itself, then the weapon type, then every item.
 if(k.own!==false&&RQ.g[k.id]){const mel=f.mel&&k.d.tg.includes('melee');stop.push(...say('The '+k.d.n+' gem',test(k.d.n,RQ.g[k.id].map(m=>Math.floor(gemReq(k.rl||k.lv,m)*mg)),'skill',f.hi?'hi':mel?'str':'')));const gl=gemLv(k.rl||k.lv);if(gl>lvl)stop.push(`The ${k.d.n} gem needs level ${gl}, you are level ${lvl}.`)}
 const w1=items.find(i=>i.slot==='Weapon 1'),w2=items.find(i=>i.slot==='Weapon 2'),wt=k.d.wt,ty=i=>i&&typed(i).t,shields=wt&&WL(wt).every(x=>SH.test(x));let from=null;
 if(wt){const ok=x=>x&&wt.includes(ty(x));from=ok(w1)?w1:ok(w2)&&(shields||SH.test(ty(w2)))?w2:null;if(!from&&!(!w1&&wt.includes('None'))){const T=WL(wt),list=T.length>5?'a martial weapon it supports':T.map(an).join(' or '),hold=shields?w2:w1;stop.push(!T.length?`${k.d.n} only works with empty hands.`:`${k.d.n} needs ${list}, ${hold?'you hold '+an(ty(hold)):shields?'your off-hand is empty':'you have no weapon'}.`)}}
 for(const it of items){if(/^Jewel/.test(it.slot))continue;const w=/^Weapon/.test(it.slot)&&D.b.some(b=>it.head.includes(b.n)),g=it.slot==='Gloves'&&f.gl,r=g?[0,0,0]:itemReq(it).map((x,i)=>w&&f.mh&&!i&&it.slot==='Weapon 1'?0:Math.floor(x*(w?mw:mi)+1e-6)),M=say(it.name,test(it.name,r,'item',f.mel&&w&&/Mace|Sword|Axe|Quarterstaff|Spear|Flail|Claw|Dagger|Talisman/.test(ty(it))?'str':''));if(it.rq>lvl)M.push(`${it.name} needs level ${it.rq}, you are level ${lvl}.`);if(M.length){bad.push({slot:it.slot,n:it.name,m:M});if(it===from||it===w1&&k.d.p.some(p=>p?.a)&&!shields)stop.push(...M)}}
 const c=[0,0,0];o.rq.forEach(x=>{if(x.s&&(!x.slot||items.some(i=>i.slot===x.slot&&i.lines.some(l=>/^Grants Skill/i.test(l)))))c[x.s-1]+=5});const sm=test('Support gems',c,'support');if(sm.length)bad.push({slot:'',n:'Support gems',m:say('Your support gems together',sm)});
 o.rq.forEach(x=>{if(x.g&&x.n!==k.d.n){const M=test(x.n,x.g.map(m=>Math.floor(gemReq(x.lv,m)*mg)),'gem',f.hi?'hi':'');if(M.length)bad.push({slot:'',n:x.n,m:say('The '+x.n+' gem',M)})}});
 return{attr,need,stop:[...new Set(stop)],bad,wt:wt?WL(wt):null}}
// ---- Buffs ----
// Lists every known buff of the build with its level, its lines and the weapon set it is cast from.
// o.view is the weapon set in hand, o.oth holds the other sets' weapons and passives, o.bo holds the player's own choices.
const BLN=/^\+\d+ to Level of |Curse Magnitudes$|Effect of your Mark Skills$|^(?:Banner|Aura|Offering) Skills have [\d.]+% increased|additional (?:Curse|Mark)/i,BLC=new Map();
const blines=(o,id,at)=>{const k=id+'|'+o.asc+'|'+(o.vars?.[id]||'');let v=BLC.get(k);if(!v){const x=nodeInfo(o,id,at);v=x.s.filter(l=>BLN.test(l)).map(l=>[l,x.n]);BLC.set(k,v)}return v};
function buffs(o,items,nodes){if(!BF||!o.sets)return[];const view=o.view||o.ws,bo=o.bo||{},st=o.st,cf=o.cfg,memo={},wpn=i=>/^Weapon/.test(i.slot);
 const its=n=>n===view?items:[...items.filter(i=>!wpn(i)),...(o.oth?.[n]?.items||o.sets[n]?.items||[]).filter(wpn)];
 const src=n=>{if(memo[n])return memo[n];const ns=n===view?nodes:o.oth?.[n]?.nodes||o.all.filter(x=>!o.wsn[x]||o.wsn[x]===n),L=[];its(n).forEach(i=>i.lines.forEach(l=>{if(BLN.test(l))L.push([l,i.name||i.slot])}));if(TR)ns.forEach(x=>L.push(...blines(o,x)));return memo[n]=L};
 const grants=(i,n)=>i.lines.some(l=>/^Grants Skill:/i.test(l)&&l.endsWith(n)),all=[...new Set(['1','2',...Object.keys(o.sets).filter(x=>/^\d$/.test(x))])],rec=[];
 for(const b of o.bufs)if(!b.slot||its(b.sets[0]).some(i=>i.slot===b.slot&&grants(i,b.by||b.n)))rec.push(b);
 for(const n of all)for(const i of its(n)){if(!wpn(i)&&n!==view)continue;for(const l of i.lines){const m=l.match(/^Grants Skill: (?:Level (\d+) )?(.+)$/i);if(!m||!BF.has(m[2])||rec.some(r=>r.n===m[2]&&r.slot===i.slot&&(!wpn(i)||r.sets[0]===n)))continue;rec.push({key:'i'+n+i.slot+m[2],n:m[2],lv:+m[1]||1,sup:[],sets:wpn(i)?[n]:all,slot:i.slot})}}
 for(const b of bo.add||[])if(BF.has(b.n))rec.push({...b,sup:[],sets:b.sets||all,mine:1});
 const seen={},lim={curse:1,mark:1},R=rec.map(b=>{const d=BF.get(b.n),w=bo[b.key]||{},from=b.sets.includes(w.from)?w.from:b.sets.includes(view)?view:b.sets[0],L=src(from),k={d:{n:b.n,tg:d.t},cor:b.cor},up=[],sl=b.sup.reduce((s,u)=>s+supLevel(u.n,k.d,b.sup.length),0),at=Object.fromEntries(b.sets.map(n=>[n,Math.min(40,src(n).reduce((s,[l])=>s+levelOf(l,k),b.lv+sl))]));let lv=b.lv,mag=0;
  for(const[l,s]of L){const n=levelOf(l,k);if(n){lv+=n;up.push([n,s])}const m=l.match(/([\d.]+)% increased/);if(m&&(d.k==='curse'&&/Curse Magnitudes$/i.test(l)||d.k==='mark'&&/Mark Skills$/i.test(l)||d.k==='banner'&&/^Banner Skills have .*Magnitudes$/i.test(l)||(d.k==='banner'||d.k==='aura')&&/^Aura Skills have .*Magnitudes$/i.test(l)||d.k==='offering'&&/^Offering Skills have .*Buff effect$/i.test(l)))mag+=+m[1]}
  b.sup.forEach(u=>{const n=supLevel(u.n,k.d,b.sup.length);if(n){lv+=n;up.push([n,u.n])}});lv=Math.min(40,lv);
  const boss=(cf.enemyIsBoss||'Pinnacle')!=='None',f=(1+mag/100)*(d.k==='curse'&&boss?.5:1),C=d.c,raw=C&&(C.v[0]==='@'?(cf['use'+C.v.slice(1)]?st[C.v.slice(1)]||0:0):typeof cf[C.v]==='number'?cf[C.v]:C.d),cnt=C?Math.max(0,Math.min(C.max,w.cnt??raw)):null,def=d.g?(cf[d.g.v]??!!d.g.d)===true||!!d.g.lo&&items.some(i=>i.lines.some(l=>/^You count as on Low Life$/i.test(l))):true,ec=+cf.elementalConfluxElement||1,
   M={n:C?Math.floor(cnt/(C.div||1)+1e-4):1,mana:Math.floor((st.Mana||0)/100),pyro:Math.floor((st.Mana||0)/100)*(cf.conditionHighMana?2:1),frenzy:cf.useFrenzyCharges&&st.FrenzyCharges!==0?1:0,endurance:cf.useEnduranceCharges&&st.EnduranceCharges!==0?1:0,ecF:ec===1?1/3:ec===4?1:0,ecC:ec===1?1/3:ec===3?1:0,ecL:ec===1?1/3:ec===2?1:0,fwi:cf.flameWallInfused?1:0};
  const lines=[];for(const[t,v,x]of d.L){const q=(x?M[x]:1)*f;if(!q)continue;const pair=t.split('{}').length>2;let i=0;lines.push(t.replace(/\{\}/g,()=>{const a=pair?v[i++]:v,z=(Array.isArray(a)?a[lv-1]:a)*q;return+(d.k==='curse'||d.k==='mark'?Math.floor(z+1e-6):z.toFixed(1))}))}
  // Barrage: 2 repeats plus 1 per Frenzy Charge used, at half damage. Quality adds a little damage.
  let br=null;if(d.br){br=[2+cnt,Math.min(100,50+(b.q||0)/4)];lines.push(`Bow and spear skills that can repeat hit ${br[0]} more times for ${br[1]}% damage`)}
  return{...b,d,br,from,at,lv,up,lines,cnt,def,on:w.on??def,cut:'',gemLv:b.lv}});
 for(const n of['curse','mark'])lim[n]+=src(view).filter(([l])=>new RegExp('apply an additional '+n,'i').test(l)).length;
 [...R].sort((a,b)=>b.lv-a.lv).forEach(b=>{if(!b.on)return;if(seen[b.n]){b.cut='Your stronger '+b.n+' counts instead.';return}seen[b.n]=1});R.forEach(b=>{if(b.on&&!b.cut&&lim[b.d.k]!=null&&--lim[b.d.k]<0)b.cut=`Only one ${b.d.k} works on an enemy at a time.`});
 return R}
const live=B=>B.filter(b=>b.on&&!b.cut);
// What the buffs change on the defence side, against the buffs the imported numbers already include.
const MOREDEF=/^([\d.]+)% more (Armour|Evasion Rating|maximum Energy Shield)$/;
function buffDef(A,B,d){const m=L=>{const r=[1,1,1];live(L).forEach(b=>b.lines.forEach(l=>{const x=l.match(MOREDEF);if(x)r[{A:0,E:1,m:2}[x[2][0]]]*=1+x[1]/100}));return r},a=m(A),b=m(B),t=L=>live(L).flatMap(b=>b.lines);return{d:{add:[...(d?.add||[]),...t(B)],rem:[...(d?.rem||[]),...t(A)]},m:b.map((x,i)=>x/a[i])}}
// Effects on the enemy that are not written like item modifiers.
const FOE=/^(?:Bow and spear skills that can repeat |Enemy has |Hits ignore |Critical Hits against)/,onFoe=(l,S)=>{let m;if(m=l.match(/^Enemy has -([\d.]+)% to (Elemental|Chaos)/))(m[2]==='Chaos'?[4]:[1,2,3]).forEach(i=>S.res[i]-=+m[1]);else if(m=l.match(/^Enemy has ([\d.]+)% Elemental Exposure/))S.expo=Math.max(S.expo,+m[1]);else if(m=l.match(/^Hits ignore ([\d.]+)/))S.armour=Math.max(0,S.armour-m[1]);else if(m=l.match(/have \+([\d.]+)% to Critical/))S.cdA+=m[1]/Math.max(.01,1+S.cdI/100)};
function build(o0,ix,BLANK,calc,fix){const own=o0;if(o0.org)o0={...o0,...o0.org};const items=mirror(xp(o0,o0.items,o0.nodes,o0.attrNow)),o={...o0,items,nodes:[...o0.nodes]};
 const F=special(o,items,o.nodes,o.attrNow||o.attr),small=x=>F.small&&TR?.get(x)?.k==='s'?F.small:0;o.items=ampItems(o.items,F.amp);
 items.forEach(it=>it.lines.forEach(l=>{const m=l.match(/^Allocates (.+)$/i);if(m){const n=Object.values(D.n).find(x=>x.n.toLowerCase()===m[1].toLowerCase());if(n&&!o.nodes.includes(String(n.id)))o.nodes.push(String(n.id))}const kx=keyst(l);if(kx&&!o.nodes.includes(kx))o.nodes.push(kx)}));
 const S=JSON.parse(JSON.stringify(BLANK)),k=o.skills[ix],d=k.d,notes=[],P=d.p[k.set-1]||d.p.find(Boolean),atk=!!P.a,n1=o.items.find(i=>i.slot==='Weapon 1'),W=n1&&!P.sh&&weapon(n1);
 S.mode=atk?'attack':'spell';Object.assign(S,{cc:0,bl:0,po:0});const tags=new Set(d.tg);tags.delete(atk?'spell':'attack');tags.add(atk?'attack':'spell');if(P.f.length)['projectile','melee','area'].forEach(x=>P.f.includes(x)?tags.add(x):tags.delete(x));
 if(W&&atk){const t=W.b.t.toLowerCase();t.split(' ').forEach(x=>tags.add(single(x)));tags.add('martial');(W.b.h?['two','two-handed']:['one','one-handed']).forEach(x=>tags.add(x));tags.add('handed')}if(tags.has('channel'))tags.add('channelling');
 const cf=o.cfg,foe=n=>!!cf['conditionEnemy'+n],w2=o.items.find(i=>i.slot==='Weapon 2'),R0={},c={atk,tags,cfg:cf,st:o.now?{...o.st,...o.now}:o.st,force:o.force,seen:[],locks:{},free:{},blank:()=>JSON.parse(JSON.stringify(BLANK)),far:(+(cf.enemyDistance??20))/10,foe,me:n=>n.toLowerCase()==='lowlife'&&!!c.locks['while on Low Life']||!!Object.entries(cf).find(([k,v])=>v===true&&k.toLowerCase()==='condition'+n.toLowerCase()),gems:o.gems,ele:['Chilled','Ignited','Shocked','Frozen','Electrocuted'].filter(foe).length,dual:!!(w2&&D.b.some(b=>w2.head.includes(b.n))),shield:!!w2&&/shield|buckler|targe/i.test(w2.head)},unread=[];let lv=k.lv;
 const lines=[];o.items.forEach(it=>{const wep=/^Weapon/.test(it.slot)&&D.b.some(b=>it.head.includes(b.n));it.lines.forEach(l=>{if(!(wep&&LOCAL.test(l)))lines.push([l,it.name||it.slot])})});
 o.nodes.forEach(id=>{const v=TR?.get(id);if(v?.vo){const x=nodeInfo(o,id);x.s.forEach(l=>lines.push([l,x.n]));return}const n=D.n[id];if(!n)return;(n.o?.[o.asc]||n.o?.[o.cls]||n.s).forEach(l=>lines.push([small(id)?grow(l,small(id)):l,n.n]))});
 const lvS=[];lines.forEach(([l,from])=>{const n=levelOf(l,k);if(n){lv+=n;lvS.push([n,from])}});k.sup.forEach(u=>{const n=supLevel(u.n,d,k.sup.length);if(n){lv+=n;lvS.push([n,u.n])}});
 lv=Math.min(40,lv);const at=a=>a[Math.min(a.length,lv)-1];
 if(atk&&P.sh){
  // Shield skills hit with the shield: damage from the gem's level, plus some for every 15 armour or evasion on the shield.
  const z=o.items.find(i=>i.slot==='Weapon 2'),pl=z?z.d?.some(v=>v>0)?z.d:plate(z):[0,0];S.cc=P.cr;S.rate=1000/(d.at||1000);S.eff=at(P.m)*100;S.spdM=d.sp||0;P.sh.b.forEach(([t,a,b])=>{S.b0[t]+=at(a);S.b1[t]+=at(b)});P.sh.p.forEach(([t,div,w,a,b])=>{const n=Math.floor(((w.includes('a')?pl[0]:0)+(w.includes('e')?pl[1]:0))/div);S.b0[t]+=n*at(a);S.b1[t]+=n*at(b)})}
 else if(atk){if(W){S.b0=W.min.slice();S.b1=W.max.slice();S.cc=P.cr||W.cc;S.rate=W.r;S.cdA=W.cd}else notes.push('No weapon was found, so base damage is empty.');S.eff=at(P.m)*100;S.spdM=d.sp||0}
 else{S.cc=P.cr;S.rate=d.c?+(1/d.c).toFixed(4):1}
 if(P.d)for(const i in P.d){S.b0[i]+=at(P.d[i][0]);S.b1[i]+=at(P.d[i][1])}
 (P.cv||[]).forEach(([p,f,t])=>S.conv.push({p,f,t}));(P.gn||[]).forEach(([p,f,t])=>S.gain.push({p,f,t}));
 own.ctx=c;c.k=k;c.pspd=tags.has('projectile')&&(k.sup.some(u=>u.m.some(m=>m[0]==='B'))||lines.some(([l])=>/^Increases and Reductions to Projectile Speed also apply to Damage/i.test(l)&&(!/with Bows/i.test(l)||tags.has('bow'))));
 const trig=TRIG[d.n],tr=trig&&hitRate(o,lines);if(trig){c.locks['while Sprinting']=d.n}states(lines,c);
 // Keeps where each point of penetration comes from.
 const pens=new Map(),pt=(src,f)=>{const a=S.pen.slice(),r=f();if(S.pen.some((v,i)=>v!==a[i])){const e=pens.get(src)||[0,0,0,0,0];S.pen.forEach((v,i)=>e[i]+=v-a[i]);pens.set(src,e)}return r};
 let read=0;lines.forEach(([l,s])=>{const r=pt(s,()=>apply(l,c,S,s));if(r===1)read++;else if(r===2)unread.push([l,s])});
 let cdM=1,noCrit=false;k.sup.forEach(u=>u.m.forEach(m=>pt(u.n,()=>{if(m[0]==='x'){if(m[4].every(x=>tags.has(x))){const core=Math.abs(m[1])+'% '+(m[1]<0?'less ':m[2]==='s'?'more ':'more ')+({0:'Physical ',1:'Fire ',2:'Cold ',3:'Lightning ',4:'Chaos ',e:'Elemental ',a:''})[m[3]]+(m[2]==='s'?'Skill Speed':'Damage');gate({core,key:m[5],...(m[5].startsWith('for each')?{n:1,cap:0,unit:'elemental ailment'}:{})},core+' '+m[5],c,S,u.n,(x,t)=>applyCore(x,c,t,u.n))}}else if(m[0]==='d'){if(m[3].every(x=>tags.has(x)))S.more.push({n:u.n.slice(0,40),p:m[1],t:m[2]})}else if(m[0]==='s'){if(!m[2]||tags.has(m[2]))S.spdM=((1+S.spdM/100)*(1+m[1]/100)-1)*100}else if(m[0]==='i'){if(tags.has(m[2]))S.spd+=m[1]}else if(m[0]==='p')[1,2,3].forEach(i=>S.pen[i]+=m[1]);else if(m[0]==='f')S.pen[1]+=100;else if(m[0]==='k')S.cdI+=m[1];else if(m[0]==='K')cdM*=1+m[1]/100;else if(m[0]==='P'){if(c.pspd)S.inc+=m[1]}else if(m[0]==='N')noCrit=true;else if(m[0]==='B');else if(m[0]==='C')S.cold=1;else if(m[0]==='c')S.ccI=((1+S.ccI/100)*(1+m[1]/100)-1)*100;else S.gain.push({p:m[1],f:m[3]??'a',t:m[2]})})));
 const BL=o0.bnow||buffs(o,items,o.nodes),bon=live(BL).filter(b=>!(b.d.nc&&tags.has('channel'))&&!(b.d.ele&&!['fire','cold','lightning'].some(x=>tags.has(x))));bon.forEach(b=>b.lines.forEach(l=>{if(!FOE.test(l))pt(b.n,()=>applyCore(l,c,S,b.n))}));
 if(F.might)S.gain.push({p:+(F.might*(1+F.mightMag*Math.floor((o.st.Mana||0)/100)/100)).toFixed(1),f:'a',t:4});if(F.breach)S.gain.push({p:100+F.rem,f:'a',t:4});if(F.rand)[1,2,3].forEach(t=>S.gain.push({p:+(F.rand/3).toFixed(2),f:'a',t}));if(F.expo)S.expo=Math.max(S.expo,F.expo);if(F.cir)S.cir=true;if(!atk){S.spd+=F.surge;if(F.crit)S.cc=F.crit}
 if(S.cold){S.gain.forEach(g=>g.t=2);delete S.cold}
 if(cdM!==1)S.cdI=((1+S.cdI/100)*cdM-1)*100;if(noCrit)S.cc=S.ccI=0;
 R0.conds=c.seen;
 const g=o.cfg,boss=g.enemyIsBoss||'Pinnacle';S.res=[0,...['Fire','Cold','Lightning','Chaos'].map((t,i)=>num(g['enemy'+t+'Resist']??(i<3?{None:0,Boss:30}[boss]??50:0)))];S.armour=num(g.enemyArmour??8063);S.uniq=boss!=='None';S.less=boss==='Uber'?70:0;if(g.conditionEnemyShocked)S.shock=num(g.conditionShockEffect)||20;if(g.conditionEnemyMoving)S.mov=true;bon.forEach(b=>b.lines.forEach(l=>{if(FOE.test(l))onFoe(l,S)}));
 const st=o.st;if(!(st.AverageDamage>0))st.AverageDamage=st.AverageHit>0?st.AverageHit*(st.HitChance??100)/100:st.TotalDPS>0&&st.Speed>0?st.TotalDPS/st.Speed:0;
 k.sup.forEach(u=>{if(u.n==="Rigwald's Ferocity"){const two=(o.view||o.ws)==='2';S.spd+=two?-10:30;S.more.push({n:u.n+', weapon set '+(two?2:1),p:two?30:-15,t:'a'})}else if(u.n==="Tul's Stillness")S.gain.push({p:40,f:'2',t:4})});
 if(trig){const A=o.st.MainHandAccuracy,ee=g.enemyEvasion;S.acc=A>0&&ee>0?Math.max(5,Math.min(100,Math.round(A*(o.accK||1)*125/(A*(o.accK||1)+ee*.3)))):o.st.HitChance||100}
 const R={S,pens:[...pens],bufs:BL,trig:tr,name:d.n,part:P.l,lv,gemLv:k.lv,lvS,read,unread,notes,conds:R0.conds,main:k.main,pob:null,adj:0};
 // Skills without a rate of their own, such as Heralds, are counted as one hit.
 if(d.av&&!trig){S.rate=1;S.spd=0;S.spdM=0;if(k.main&&!(st.TotalDPS>0)&&st.AverageDamage>0)st.TotalDPS=st.AverageDamage}
 // Some skills must be charged before they fire, counted in attack times.
 if(d.ht)S.rate/=d.ht;
 const cool=trig||d.av?0:coolOf(d,k.sup,lines,lv),nat=S.rate*(1+S.spd/100)*(1+S.spdM/100);
 const bar=d.br&&bon.find(b=>b.br);S.hits=(bar?1+bar.br[0]*bar.br[1]/100:1);const raw={cdA:S.cdA};['ig','bl','po','igM','blM','poM'].forEach(x=>raw[x]=S[x]);
 if(fix){S.acc=Math.min(100,fix.acc*(o.accK||1));S.spdM=((1+fix.spdM/100)*(1+S.spdM/100)/(1+fix.s0/100)-1)*100;S.ccF=noCrit?0:fix.ccF;S.cdA=raw.cdA+fix.cdA;for(const x in fix.d)S[x]=Math.max(0,raw[x]+fix.d[x]);if(fix.adj)S.more.push({n:'Match to Path of Building',p:fix.adj,t:'a'})}
 else if(k.main&&st.AverageDamage>0&&st.TotalDPS>0){
  S.acc=st.HitChance||100;const tie=(want,get,set)=>{for(let i=0;i<40;i++){const h=get();if(!(h>0)||Math.abs(h/want-1)<1e-9)break;set(want/h)}};
  raw.s0=S.spdM;S.spdM=0;const r=calc(S).rate*S.hits;if(r>0)S.spdM=+((st.TotalDPS/st.AverageDamage/r-1)*100).toFixed(4);
  if(st.CritChance!=null){const w=st.CritChance-calc(S).cc*100;S.ccF=+w.toFixed(4)}
  if(st.CritMultiplier>=1){const b=(st.CritMultiplier-1)*100/(1+S.cdI/100)-100;S.cdA=+b.toFixed(4)}
  const want=st.AverageDamage/(S.acc/100);if(calc(S).hit>0){const row={n:'Match to Path of Building',p:0,t:'a'};S.more.push(row);tie(want,()=>calc(S).hit,q=>row.p=((1+row.p/100)*q-1)*100);row.p=+row.p.toFixed(4);R.adj=row.p;if(Math.abs(row.p)<.05){S.more.pop();R.adj=0}}else notes.push('Base damage could not be read for this skill.');
  ['Ignite','Bleed','Poison'].forEach((n,i)=>{const f=['ig','bl','po'][i],w=st[n+'DPS']||0;if(!(w>0)){S[f]=0;return}S[f]=100;const h=calc(S).A[i],full=h.one*h.lim;if(!(full>0))return;if(full<w){S[f+'M']=+(((100+S[f+'M'])*w/full)-100).toFixed(4)}for(let j=0;j<30;j++){const q=calc(S).A[i].dps;if(q<=w*1.000001)break;S[f]*=w/q}if(calc(S).A[i].dps<w*.999){S.poS=Math.max(1,S.poS)}S[f]=+S[f].toFixed(4)});
  R.fix={acc:S.acc,spdM:S.spdM,s0:raw.s0,ccF:S.ccF,cdA:S.cdA-raw.cdA,adj:R.adj,d:{}};for(const x of['ig','bl','po','igM','blM','poM'])R.fix.d[x]=S[x]-raw[x];
  R.pob=st.TotalDPS+(st.IgniteDPS||0)+(st.BleedDPS||0)+(st.PoisonDPS||0)}
 if(cool&&1/cool<nat){const cap=fix?fix.cap!==false:!R.fix||Math.abs(st.TotalDPS/st.AverageDamage/S.hits*cool-1)<.03;if(R.fix)R.fix.cap=cap;if(cap){S.rate=1/cool;S.spd=0;S.spdM=0;R.cool=cool}}
 if(d.av&&!trig){S.rate=1;S.spd=0;S.spdM=0;R.av=true}
 if(trig){S.rate=+tr.rate.toFixed(3);S.spd=0;S.spdM=0;R.pob=null}
 return R}
// ---- Gear swaps: catalogue, pasted items and hit pool ----
let G=null;
async function gear(){if(G)return G;const r=await fetch('gear.json');if(!r.ok)throw Error('Could not load the item list. Reload the page and try again.');return G=await r.json()}
const implicits=g=>new Set((G.find(x=>!x.u&&x.n===g.b)?.L||[]).map(l=>l.replace(/[\d.]+/g,'#')));
const fromCat=(g,slot)=>({slot,name:g.n,head:g.n+' | '+(g.b||g.n),t:g.t,q:g.q||0,h:g.h||0,lines:g.L.map(l=>/^Grants Skill: Level \(/i.test(l)?l.replace(/\((\d+)-(\d+)\)/,(_,a,b)=>Math.floor((+a+ +b)/2)):l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g,(_,a,b)=>+((+a+ +b)/2).toFixed(1))),d:g.d||[0,0,0,0],w:g.w,c:g.c,r:g.r,u:g.u,rq:g.lv,rad:g.rad,lim:g.lim,k:g.L.map(l=>!g.u||/^Grants Skill/.test(l)||implicits(g).has(l.replace(/[\d.]+/g,'#'))?'implicit':'')});
const catOf=it=>{let b=null;const z=it.head.split(' | ').pop();for(const g of G)if(!g.u&&g.n===z)return g;for(const g of G)if(!g.u&&it.head.includes(g.n)&&(!b||g.n.length>b.n.length))b=g;return b};
function typed(it){if(it.t)return it;const c=catOf(it);if(!c)return it;const r={...it,t:c.t,h:c.h||0},w=!it.w&&weapon(it);if(w){r.w=w.min.map((x,i)=>[x,w.max[i]]);r.c=+w.cc.toFixed(2);r.r=w.r}return r}
// Builds an item from text: copied in game, exported by Path of Building, or typed by hand.
const RAR=['Normal','Magic','Rare','Unique'];
function rarityOf(t){const m=String(t).match(/^\s*Rarity:\s*(\w+)/im);return m&&RAR.find(r=>r.toLowerCase()===m[1].toLowerCase())||null}
// Armour, evasion, energy shield and ward from the base, its quality and the item's own modifiers.
function plate(it,c=catOf(it)){if(!c?.d)return[0,0,0,0];const flat=[0,0,0,0],inc=[0,0,0,0],K=[/Armour/i,/Evasion/i,/Energy Shield/i,/Ward/i];it.lines.forEach(l=>{if(!LOC.test(l))return;const p=l.match(/^([\d.]+)% (increased|reduced)/i),f=l.match(/^\+?([\d.]+) to/i);K.forEach((r,k)=>{if(r.test(l)){if(p)inc[k]+=/red/i.test(p[2])?-p[1]:+p[1];else if(f)flat[k]+=+f[1]}})});return c.d.map((x,k)=>x||flat[k]?Math.round((x/(1+(c.q||0)/100)+flat[k])*(1+inc[k]/100)*(1+it.q/100)):0)}
function paste(txt,rar){const all=String(txt).replace(/\r/g,'').split('\n').map(s=>s.trim()).filter(Boolean);if(!all.length)throw Error('Type or paste an item first.');
 const ri=all.findIndex(l=>/^Rarity:/i.test(l)),L=all.slice(ri+1).filter((l,k)=>!(ri<0&&/^Item Class:/i.test(l)));let cut=-1,c=null;
 for(let k=0;k<Math.min(4,L.length)&&!/^-{4,}/.test(L[k]);k++){const f=G.filter(g=>!g.u&&L[k].toLowerCase().includes(g.n.toLowerCase())).sort((a,b)=>b.n.length-a.n.length)[0];if(f&&(!c||L[k].toLowerCase()===f.n.toLowerCase()||f.n.length>c.n.length)){c=f;cut=k}}
 if(!c)throw Error('No item type found. The first or second line must name a base such as Tribal Bow or Sapphire Ring, in English.');
 const head=L.slice(0,cut+1),it={name:head[0],head:head.join(' | ')+(head.join(' ').includes(c.n)?'':' | '+c.n),q:0,d:[0,0,0,0],lines:[],k:[],t:c.t,h:c.h||0,rar:rar||rarityOf(txt)||'Rare'},n=s=>+s.replace(/,/g,''),w=[[0,0],[0,0],[0,0],[0,0],[0,0]],ele=[],rest=L.slice(cut+1);let isW=false,isD=false,past=!rest.some(l=>/^Item Level:/i.test(l));
 let hk='',nImp=0;for(let l of rest){let m;if(m=l.match(/^Radius: ([A-Za-z ]+)/i))it.rad=m[1].trim();if(m=l.match(/^Limited to: (\d+)/i))it.lim=+m[1];if(m=l.match(/^Sockets: (.*)/i))it.sk=(m[1].match(/S/g)||[]).length;if(m=l.match(/^Rune: (.*)/i))(it.rn=it.rn||[]).push(/^none$/i.test(m[1])?'':m[1]);if(/^\{ /.test(l))hk=kindOf(l);if(m=l.match(/^Implicits: (\d+)/i))nImp=+m[1];if(m=l.match(/^(?:LevelReq|Level|Requires:? Level):? (\d+)/i))it.rq=+m[1];if(/^Item Level:/i.test(l)){past=true;continue}
  if(m=l.match(/^Quality.*?:\s*\+?(\d+)/i))it.q=+m[1];else if(m=l.match(/^(Armour|Evasion Rating|Evasion|Energy Shield|Runic Ward|Ward):\s*([\d,]+)/i)){it.d[{armour:0,evasion:1,'evasion rating':1,'energy shield':2}[m[1].toLowerCase()]??3]=n(m[2]);isD=true}
  else if(m=l.match(/^(Physical|Fire|Cold|Lightning|Chaos) Damage:\s*([\d,]+)\s*[-–]\s*([\d,]+)/i)){w[T.findIndex(t=>t.toLowerCase()===m[1].toLowerCase())]=[n(m[2]),n(m[3])];isW=true}
  else if(/^Elemental Damage:/i.test(l)){isW=true;for(const x of l.matchAll(/([\d,]+)\s*[-–]\s*([\d,]+)([^\d]*)/g))ele.push([n(x[1]),n(x[2]),(x[3].match(/fire|cold|lightning/i)||[''])[0].toLowerCase()])}
  else if(m=l.match(/^Critical Hit Chance:\s*([\d.]+)/i)){it.c=+m[1]}else if(m=l.match(/^Attacks per Second:\s*([\d.]+)/i)){it.r=+m[1]}
  else if(/^-{4,}|^\{ |^(Item Class|Requires|Requirements|Sockets?|Level|LevelReq|Str|Dex|Int|Note|Implicits|Rune|Unique ID|Crafted|Prefix|Suffix|Variant|Selected Variant|Version|League|Source|Charm Slots|Spirit|Block chance|Radius|Limited to|Reload Time)\b[^:]*:|^Unidentified|^(?:Place into an allocated|Right click to)/i.test(l)||!past)continue;
  else it.k.push(kindOf(l)||hk||(it.k.length<nImp?'implicit':'')),it.lines.push(l.replace(/\{[^}]*\}/g,'').replace(/\s*\((?:implicit|rune|enchant|crafted|fractured|desecrated|augmented|bonded)\)/gi,'').replace(/([\d.]+)\([\d.-]+\)/g,'$1').replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g,(_,a,b)=>+((+a+ +b)/2).toFixed(1)).replace(/^adds /i,'Adds ').replace(/\b(physical|fire|cold|lightning|chaos) (damage|resistance)\b/gi,(_,a,b)=>a[0].toUpperCase()+a.slice(1).toLowerCase()+' '+b[0].toUpperCase()+b.slice(1).toLowerCase()).trim())}
 if(ele.length){const o=[1,2,3].filter(k=>it.lines.some(l=>new RegExp('^Adds .* '+T[k]+' Damage$','i').test(l))||c.w?.[k]?.[1]>0);ele.forEach((e,k)=>{const x=e[2]?T.findIndex(t=>t.toLowerCase()===e[2]):o[k];if(x)w[x]=[e[0],e[1]]})}
 // Without finished numbers in the text, work them out from the base, its quality and the local modifiers.
 if(c.w){if(isW){it.w=w;it.c??=c.c;it.r??=c.r}else{const z=weapon({...it,w:undefined});it.w=z.min.map((x,k)=>[x,z.max[k]]);it.c??=+z.cc.toFixed(2);it.r??=z.r}}
 if(c.d&&!isD)it.d=plate(it,c);
 return it}
const SHIELD=/Shield|Buckler|Targe|Focus/,slotsFor=t=>({Helmet:['Helmet'],'Body Armour':['Body Armour'],Gloves:['Gloves'],Boots:['Boots'],Belt:['Belt'],Amulet:['Amulet'],Ring:['Ring 1','Ring 2'],Quiver:['Weapon 2']})[t]||(SHIELD.test(t)?['Weapon 2']:['Weapon 1','Weapon 2']);
// Sockets for jewels that are allocated on the tree, plus the extra ones that the Voices jewel opens.
const jewelSlots=(o,ed)=>{const on=(ed?ed.nodes:o.all).filter(n=>TR?.get(n)?.k==='j'&&!o.skip.has(n)).sort((a,b)=>a-b);return[...on.map(n=>'Jewel:'+n),...o.items.filter(i=>/^Jewel:/.test(i.slot)&&!TR?.has(i.node)).map(i=>i.slot)]};
// Jewels that count: in an allocated socket, and not over their "Limited to" number.
function jewelsOn(o,items,ed){const S=new Set(jewelSlots(o,ed)),n={};let L=items.filter(i=>!/^Jewel:/.test(i.slot)||S.has(i.slot));if(!L.some(i=>/^Jewel:/.test(i.slot)&&i.lines.some(l=>/Sinister Jewel socket/i.test(l))))L=L.filter(i=>!/^Jewel:/.test(i.slot)||TR.has(i.slot.slice(6)));return L.filter(i=>!/^Jewel:/.test(i.slot)||!i.lim||(n[i.name]=(n[i.name]||0)+1)<=i.lim)}
const RAD={Small:1000,Medium:1150,Large:1300,'Very Large':1500},rep=(l,n)=>n<1?[]:n===1?[l]:/^[+-]?\d/.test(l)&&(l.match(/\d+(?:\.\d+)?/g)||[]).length===1&&!/Level/.test(l)?[l.replace(/\d+(?:\.\d+)?/,x=>+(x*n).toFixed(2))]:Array(n).fill(l);
const bareJ=l=>l.replace(/^(?:Small|Notable) Passive Skills in Radius also grant /i,'').replace(/ per socketed Grand Spectrum$/i,''),RADL=/^(?:[\d.]+% (?:increased|reduced) Effect of (?:Small|Notable) Passive Skills in Radius|Upgrades Radius to .+)$/i;
// Passives of one kind inside a jewel's radius. Distances use the tree's own coordinates.
function inRadius(id,nodes,it,wide){const c=TR.get(id);if(!c)return{s:[],n:[]};const up=it.lines.map(l=>l.match(/^Upgrades Radius to (.+)$/i)).find(Boolean),R=(RAD[up?up[1]:it.rad]||RAD.Small)*.84*(it.u||it.rar==='Unique'?1:1+wide/100),r={s:[],n:[]};for(const x of nodes){const n=TR.get(x);if(n&&!n.a&&(n.k==='s'||n.k==='n')&&(n.x-c.x)**2+(n.y-c.y)**2<=R*R)r[n.k].push(x)}return r}
// Rewrites jewel lines into what they add for this tree: radius jewels, Grand Spectrum and The Adorned.
function xp(o,items,nodes,attr){const J=items.filter(i=>/^Jewel:/.test(i.slot));if(!J.length||!TR)return items;const ad={},gs=J.filter(i=>i.name==='Grand Spectrum').length,T=nodes.flatMap(x=>TR.get(x)?.a||TR.get(x)?.k==='n'?nodeInfo(o,x,attr).s:[]),sum=r=>T.reduce((s,l)=>s+ +(l.match(r)?.[1]||0),0),wide=sum(/^Non-Unique Time-Lost Jewels have ([\d.]+)% increased Radius/i),small=sum(/^([\d.]+)% increased effect of Small Passive Skills$/i);
 J.forEach(i=>{const m=i.lines.join(' ').match(/([\d.]+)% increased Effect of Jewel Socket Passive Skills containing Corrupted (Magic|Rare) Jewels/i);if(m)ad[m[2]]=+m[1]});
 return items.map(i=>{if(!/^Jewel:/.test(i.slot))return i;const id=i.slot.slice(6),a=TR.has(id)&&i.lines.some(l=>/^(?:Twice )?Corrupted$/i.test(l))?ad[i.rar]||0:0,sc=l=>a?grow(l,a):l;if(!a&&!i.lines.some(l=>/ in Radius|per socketed Grand Spectrum/i.test(l)))return i;
  const eff=k=>i.lines.reduce((s,l)=>{const m=l.match(/^([\d.]+)% (increased|reduced) Effect of (Small|Notable) Passive Skills in Radius$/i);return s+(m&&m[3][0].toLowerCase()===k?(/red/i.test(m[2])?-m[1]:+m[1]):0)},0),es=eff('s'),en=eff('n'),N=inRadius(id,nodes,i,wide),out=[];
  for(const l of i.lines){let m;if(RADL.test(l))continue;if(m=l.match(/^(Small|Notable) Passive Skills in Radius also grant (.+)$/i)){const s=/small/i.test(m[1]),e=s?es+small:en,g=sc(m[2]);out.push(...rep(e?grow(g,e):g,N[s?'s':'n'].length))}else if(/ per socketed Grand Spectrum$/i.test(l))out.push(...rep(sc(bareJ(l)),gs));else out.push(sc(l))}
  const more=(L,p)=>{if(p)L.forEach(x=>nodeInfo(o,x,attr).s.forEach(l=>{if(/\d/.test(l)){const g=grow(l,Math.abs(p)-100);out.push(p>0?g:/increased/.test(g)?g.replace('increased','reduced'):g.replace(/^\+/,'-'))}}))};more(N.s,es);more(N.n,en);return{...i,lines:out,k:null}})}
function fitsSlot(o,ix,slot,g,w1){if(/^Jewel:/.test(slot))return g.t==='Jewel';if(!slotsFor(g.t).includes(slot))return false;const P=o.skills[ix].d;
 // Skills that hit with the shield work with any weapon in the main hand.
 if(slot==='Weapon 1')return !P.wt||P.wt.includes(g.t)||P.wt.every(x=>SH.test(x));
 if(slot==='Weapon 2'){if(!w1)return SHIELD.test(g.t);if(w1.t==='Bow')return g.t==='Quiver';if(w1.h)return false;return g.t!=='Quiver'&&!g.h}return true}
function wear(o,sw){let L=(o.wb?[...o.items.filter(i=>!/^Weapon/.test(i.slot)),...o.wb]:o.items).filter(i=>!(i.slot in sw)).map(typed);for(const s in sw)if(sw[s])L.push({...sw[s],slot:s});const a=L.find(i=>i.slot==='Weapon 1'),b=L.find(i=>i.slot==='Weapon 2');let off=null;
 if(a&&b&&('Weapon 1' in sw)&&!('Weapon 2' in sw)){const ok=a.t==='Bow'?b.t==='Quiver':!a.h&&b.t!=='Quiver';if(!ok){L=L.filter(i=>i!==b);off=b.name}}return{items:L,off}}
const LOC=/^(?:[\d.]+% (?:increased|reduced) (?:Armour|Evasion Rating|Evasion|Energy Shield|Runic Ward|Ward)(?:(?:,| and|, and) (?:Armour|Evasion Rating|Evasion|Energy Shield|Runic Ward|Ward))*|\+?[\d.]+ to (?:Armour|Evasion Rating|maximum Energy Shield|maximum Runic Ward|Runic Ward))$/i;
function defLine(l,s,arm){let m;const v=x=>+x;if(SIT.test(l)||/minion|allies/i.test(l))return 0;if(arm&&LOC.test(l))return 1;if(/^You are Cursed with Despair$/i.test(l)){s.res[3]-=30;return 1}
 if(m=l.match(/^([+-]?[\d.]+) to (.+)$/)){const n=v(m[1]),t=m[2];let g;if(/^maximum Life$/i.test(t))s.life+=n;else if(/^maximum Energy Shield$/i.test(t))s.f[2]+=n;else if(/^Armour$/i.test(t))s.f[0]+=n;else if(/^Evasion Rating$/i.test(t))s.f[1]+=n;else if(/^(maximum )?(Runic )?Ward$/i.test(t))s.f[3]+=n;else if(/^Accuracy Rating$/i.test(t))s.acc+=n;
  else if(/^(all Attributes|(Strength|Dexterity|Intelligence)( and (Strength|Dexterity|Intelligence))?)$/i.test(t)){if(/all|Strength/i.test(t))s.str+=n;if(/all|Dexterity/i.test(t))s.dex+=n;if(/all|Intelligence/i.test(t))s.int+=n}else return 0;return 1}
 if(m=l.match(/^([+-]?[\d.]+)% to (maximum )?(.+?) Resistances?$/i)){const t=m[3],a=m[2]?s.max:s.res;let ok=0;['Fire','Cold','Lightning','Chaos'].forEach((r,i)=>{if(new RegExp('\\b'+r+'\\b','i').test(t)||/^all$/i.test(t)||i<3&&/^all Elemental$/i.test(t)){a[i]+=v(m[1]);ok=1}});return ok}
 if(m=l.match(/^([\d.]+)% (increased|reduced) (.+)$/i)){const n=m[2]==='reduced'?-m[1]:+m[1],t=m[3];if(/^maximum Life$/i.test(t)){s.lifeI+=n;return 1}if(/^Accuracy Rating$/i.test(t)){s.accI+=n;return 1}
  if(/^(Global )?(maximum )?(Armour|Evasion Rating|Evasion|Energy Shield|Runic Ward|Ward|Defences|,|and|\s)+$/i.test(t)){[/Armour|Defences/i,/Evasion|Defences/i,/Energy Shield|Defences/i,/Ward|Defences/i].forEach((r,i)=>{if(r.test(t))s.i[i]+=n});return 1}}
 return 0}
const total=items=>{const s={life:0,lifeI:0,f:[0,0,0,0],i:[0,0,0,0],acc:0,accI:0,str:0,dex:0,int:0,res:[0,0,0,0],max:[0,0,0,0]};mirror(items).forEach(it=>{it.d?.forEach((x,k)=>s.f[k]+=x);const arm=!!it.d?.some(x=>x>0);it.lines.forEach(l=>defLine(l,s,arm))});return s};
const ACC=[32,35,39,43,48,52,57,62,67,72,78,84,90,96,103,110,117,124,132,140,149,158,167,176,186,196,207,218,230,242,254,267,281,295,309,325,340,356,373,391,409,428,447,468,489,511,533,557,581,606,632,659,688,717,747,778,810,844,878,914,951,990,1030,1071,1114,1158,1204,1251,1300,1351,1403,1457,1514,1572,1632,1694,1758,1824,1893,1964,2038,2114,2192,2273,2357,2444,2534,2626,2722,2821,2923,3029,3138,3251,3368,3488,3613,3741,3874,4011];
const RN=['Fire','Cold','Lightning','Chaos'],PN=['Armour','Evasion','EnergyShield','Ward'];
// ---- Passive tree ----
let TR=null;
async function tree(){if(TR)return TR;const r=await fetch('tree.json');if(!r.ok)throw Error('Could not load the passive tree. Reload the page and try again.');const m=new Map();m.asc=[];for(const n of await r.json())n.k==='A'?m.asc.push(n):m.set(String(n.i),n);return TR=m}
const AT={str:'Strength',dex:'Dexterity',int:'Intelligence'},nodeInfo=(o,id,attr)=>{const n=TR.get(id);if(!n)return{n:'',s:[]};if(n.k==='a'){const k=(attr||o.attr)[id];return k?{n:AT[k],s:['+5 to '+AT[k]]}:{n:'Attribute',s:['+5 to Strength, Dexterity or Intelligence']}}const v=n.vo&&n.vo.find(y=>y.e===+o.vars?.[id]);if(v)return{n:v.n,s:v.s};const x=n.o?.[o.asc]||n.o?.[o.cls];return x||{n:n.n,s:n.s||[]}};
function treeDelta(o,ed){if(!ed||!TR)return null;const add=[],rem=[],o2={...o,...only(ed)},was=new Set(o.nodes),now=new Set(ed.nodes.filter(x=>!o.skip.has(x)));for(const x of new Set([...was,...now])){const a=was.has(x)?nodeInfo(o,x).s:[],b=now.has(x)?nodeInfo(o2,x,ed.attr).s:[];if(a.join('|')!==b.join('|')){rem.push(...a);add.push(...b)}}return{add,rem}}
// Special modifiers that change how other numbers work. Read from every worn item and allocated passive.
function special(o,items,nodes,attr){const f={life:1,d:[1,1,1,1],taken:1,takenE:1,mom:0,momE:0,prev:0,res:0,esLife:0,chaos2:0,armEva:0,fireShare:0,fireMax:0,strI:0,dexI:0,intI:0,amp:0,small:0,esBody:0,body:[0,0,0,0],boots:0,bodyHalf:0,rem:0,might:0,mightMag:0,cir:0,expo:0,rand:0,breach:0,smith:0,surge:0,crit:0,att:1,att2:1,deE:0,deA:0,deF:0,deI:0,prev2:0,evMax:95,noEv:0,evBad:0,deLucky:0,arm:[0,0,0,0],eva:[0,0,0,0]};
 const plain=items.find(i=>i.slot==='Body Armour'),normal=!plain||!D.b.length||plain.u===undefined&&!!G?.find(g=>!g.u&&g.n===plain.name)&&plain.lines.length<3,ls=[];items.forEach(i=>i.lines.forEach(l=>{if(isSp(l))ls.push(l)}));nodes.forEach(x=>{const n=TR?.get(x);if(n&&n.k!=='a')nodeInfo(o,x,attr).s.forEach(l=>{if(isSp(l))ls.push(l)})});
 for(let l of ls){let m;const g=/^Body Armour grants /.test(l);if(g){if(!normal)continue;l=l.replace(/^Body Armour grants /,'')}
  if(m=l.match(/^([\d.]+)% (more|less) maximum Life$/i))f.life*=1+(m[2]==='less'?-1:1)*m[1]/100;
  else if(m=l.match(/^([\d.]+)% (more|less) (Armour and Evasion Rating|Armour|Evasion Rating|maximum Energy Shield)$/i)){const k=1+(m[2]==='less'?-1:1)*m[1]/100;if(/armour/i.test(m[3]))f.d[0]*=k;if(/evasion/i.test(m[3]))f.d[1]*=k;if(/shield/i.test(m[3]))f.d[2]*=k}
  else if(m=l.match(/^(?:Take )?([\d.]+)% less (Elemental )?Damage(?: taken)?$/i))f[m[2]?'takenE':'taken']*=1-m[1]/100;
  else if(m=l.match(/^([\d.]+)% of (Elemental )?Damage is taken from Mana before Life$/i))f[m[2]?'momE':'mom']+=+m[1];
  else if(m=l.match(/^([\d.]+)% of Life Loss from Hits is prevented/i))f.prev+=+m[1];
  else if(m=l.match(/^Reserves ([\d.]+)% of Life$/i))f.res+=+m[1];
  else if(m=l.match(/^\+1 to Maximum Energy Shield per (\d+) Maximum Life$/i))f.esLife+=1/m[1];
  else if(/^Chaos Resistance is doubled$/i.test(l))f.chaos2=1;
  else if(/^Physical Damage Reduction from Armour is based on your combined Armour and Evasion Rating$/i.test(l))f.armEva=1;
  else if(m=l.match(/^Modifiers to Fire Resistance also grant Cold and Lightning Resistance at ([\d.]+)% of their value$/i))f.fireShare+=m[1]/100;
  else if(/^Modifiers to Maximum Fire Resistance also grant Maximum Cold and Lightning Resistance$/i.test(l))f.fireMax=1;
  else if(m=l.match(/^([\d.]+)% (increased|reduced) (Strength|Dexterity|Intelligence|Attributes)$/i)){const v=/red/i.test(m[2])?-m[1]:+m[1];if(/^(s|a)/i.test(m[3]))f.strI+=v;if(/^(d|a)/i.test(m[3]))f.dexI+=v;if(/^(i|a)/i.test(m[3]))f.intI+=v}
  else if(m=l.match(/^([\d.]+)% increased bonuses gained from Equipped Rings and Amulets$/i))f.amp+=+m[1];
  else if(m=l.match(/^([\d.]+)% increased effect of Small Passive Skills$/i))f.small+=+m[1];
  else if(m=l.match(/^Gain additional maximum Life equal to ([\d.]+)% of the Item Energy Shield on Equipped Body Armour$/i))f.esBody+=m[1]/100;
  else if(m=l.match(/^([\d.]+)% more (Armour|Evasion Rating|Energy Shield) from Equipped Body Armour$/i))f.body[{a:0,e:/evas/i.test(m[2])?1:2}[m[2][0].toLowerCase()]]+=m[1]/100;
  else if(/^Evasion Rating from Equipped Helmet, Gloves and Boots is doubled$/i.test(l))f.boots=1;
  else if(/^Evasion Rating from Equipped Body Armour is halved$/i.test(l))f.bodyHalf=1;
  else if(m=l.match(/^Remnants you create have ([\d.]+)% increased effect$/i))f.rem+=+m[1];
  else if(/have Unholy Might$/i.test(l)&&/^While you are not on Low Mana|^You have/i.test(l))f.might=30;
  else if(m=l.match(/^([\d.]+)% increased Magnitude of Unholy Might Buffs you grant per 100 maximum Mana$/i))f.mightMag+=+m[1];
  else if(/^Critical Hits ignore non-negative Enemy Monster Elemental Resistances$/i.test(l))f.cir=1;
  else if(/^Enemies in your Presence have Exposure$/i.test(l))f.expo=30;
  else if(m=l.match(/^Gain ([\d.]+)% of Damage as Extra Damage of a random Element$/i))f.rand+=+m[1];
  else if(/^Grants Skill: Into the Breach$/i.test(l))f.breach=1;
  else if(m=l.match(PERITEM))(f.per=f.per||[]).push([+m[1],DN[m[2].toLowerCase()],+m[3],m[4].toLowerCase().split(' and ').map(x=>DN[x]),m[5]]);
  else if(m=l.match(/^Gain Deflection Rating equal to ([\d.]+)% of (Evasion Rating|Armour)$/i))f[/evas/i.test(m[2])?'deE':'deA']+=+m[1];
  else if(m=l.match(/^\+?([\d.]+) to Deflection Rating$/i))f.deF+=+m[1];
  else if(m=l.match(/^([\d.]+)% (increased|reduced) Deflection Rating$/i))f.deI+=m[2]==='reduced'?-m[1]:+m[1];
  else if(m=l.match(/^Prevent \+([\d.]+)% of Damage from Deflected Hits$/i))f.prev2+=+m[1];
  else if(m=l.match(/^-([\d.]+)% to amount of Damage Prevented by Deflection$/i))f.prev2-=+m[1];
  else if(m=l.match(/^Maximum Chance to Evade is ([\d.]+)%$/i))f.evMax=+m[1];
  else if(/^Cannot Evade Enemy Attacks$/i.test(l))f.noEv=1;else if(/^Chance to Evade is Unlucky$/i.test(l))f.evBad=1;else if(/^Chance to Deflect is Lucky$/i.test(l))f.deLucky=1;
  else if(m=l.match(/^\+?([\d.]+)% of (Armour also applies to|Evasion Rating also grants) (Elemental|Fire|Cold|Lightning|Chaos) Damage(?: reduction)?(?: taken)?(?: from Hits)?$/i)){const to=/armour/i.test(m[2])?f.arm:f.eva;['Fire','Cold','Lightning','Chaos'].forEach((r,i)=>{if(r.toLowerCase()===m[3].toLowerCase()||i<3&&/elemental/i.test(m[3]))to[i]+=+m[1]})}
  else if(/^You have Arcane Surge$/i.test(l))f.surge=15;else if(m=l.match(/^Base Critical Hit Chance for Spells is ([\d.]+)%$/i))f.crit=+m[1];else if(m=l.match(/^([\d.]+)% less Attributes$/i))f.att*=1-m[1]/100;else if(/^Inherent bonuses gained from Attributes are doubled$/i.test(l))f.att2=2;
  else if(g)f.extra=(f.extra||[]).concat(l)}
 if(f.breach&&ls.some(l=>/^All Flames of Chayula that you manifest are (Blue|Red)$/i.test(l)))f.breach=0;
 if(nodes.some(x=>TR?.get(x)?.n==="Smith's Masterwork"))f.smith=nodes.filter(x=>{const n=TR.get(x);return n?.a==='Smith of Kitava'&&n.k==='n'&&n.n!=="Smith's Masterwork"}).length*200;
 return f}
const SPEC=/^(?:\+\d+ to [\w ]+ per \d+ (?:Item )?[\w ]+ on Equipped (?:Helmet|Body Armour|Gloves|Boots)$|Body Armour grants |[\d.]+% (?:more|less) (?:maximum Life|Armour|Evasion|maximum Energy)|(?:Take )?[\d.]+% less (?:Elemental )?Damage(?: taken)?$|[\d.]+% of (?:Elemental )?Damage is taken from Mana|[\d.]+% of Life Loss from Hits is prev|Reserves [\d.]+% of Life|\+1 to Maximum Energy Shield per|Chaos Resistance is doubled|Physical Damage Reduction from Armour is based|Modifiers to (?:Maximum )?Fire Res|[\d.]+% (?:increased|reduced) (?:Strength|Dexterity|Intelligence|Attributes)$|[\d.]+% increased bonuses gained from Equipped Rings|[\d.]+% increased effect of Small|Gain additional maximum Life equal|Evasion Rating from Equipped|Remnants you create have|While you are not on Low Mana, you and Allies in your Presence have Unholy|[\d.]+% increased Magnitude of Unholy|Critical Hits ignore non-neg|Enemies in your Presence have Exposure|Gain [\d.]+% of Damage as Extra Damage of a random|Grants Skill: Into the Breach|Gain Deflection Rating equal|\+?[\d.]+ to Deflection Rating$|[\d.]+% (?:increased|reduced) Deflection Rating$|Prevent \+[\d.]+% of Damage from Deflected Hits$|-[\d.]+% to amount of Damage Prevented|Maximum Chance to Evade|Cannot Evade Enemy|Chance to (?:Evade is Unl|Deflect is L)ucky$|\+?[\d.]+% of (?:Armour also applies to|Evasion Rating also grants) (?:Elemental|Fire|Cold|Lightning|Chaos) Damage(?: reduction)?(?: taken)?(?: from Hits)?$|You have Arcane Surge|Base Critical Hit Chance for Spells|[\d.]+% less Attributes|Inherent bonuses gained from Attr)/i;
const spM=new Map(),isSp=l=>{let v=spM.get(l);if(v===undefined){v=SPEC.test(l)||/^All Flames of Chayula/i.test(l);spM.set(l,v)}return v};
const grow=(l,p)=>l.replace(/\d+(?:\.\d+)?/g,x=>/to Level of/i.test(l)?Math.floor(x*(1+p/100)):+(x*(1+p/100)).toFixed(2)),ampItems=(items,p)=>p?items.map(i=>/^(Ring|Amulet)/.test(i.slot)?{...i,lines:i.lines.map(l=>/^(?:\+|\d|Adds|Gain \d)/.test(l)?grow(l,p):l)}:i):items;
const only=ed=>({asc:ed.asc,vars:ed.vars||{}});
function shift(b,d){const s=total([]),t=total([]);d.add.forEach(l=>defLine(l,s,false));d.rem.forEach(l=>defLine(l,t,false));for(const k in b)if(Array.isArray(b[k]))b[k]=b[k].map((x,i)=>x+s[k][i]-t[k][i]);else b[k]+=s[k]-t[k];return b}
const DN={armour:0,'evasion rating':1,evasion:1,'maximum energy shield':2,'energy shield':2,'maximum runic ward':3},PERITEM=/^\+(\d+) to (Armour|Evasion Rating|maximum Energy Shield|maximum Runic Ward) per (\d+) (?:Item )?(Armour and Evasion|Armour|Evasion|Energy Shield) on Equipped (Helmet|Body Armour|Gloves|Boots)$/i;
function defence(o,items,d,ed){if(items)items=xp(ed?{...o,...only(ed)}:o,items,ed?ed.nodes.filter(x=>!o.skip.has(x)):o.nodes,ed?.attr);o={...o,items:xp(o,o.items,o.nodes)};const st=o.st,W=items||o.items,F=special(o,o.items,o.nodes),Q=ed||items?special({...o,...(ed?only(ed):{})},W,ed?ed.nodes.filter(x=>!o.skip.has(x)):o.nodes,ed?.attr):{...F},
 gear=(it,f)=>ampItems(it,f.amp).map(i=>{if(!i.d)return i;const e=[...i.d];if(i.slot==='Body Armour'){for(let k=0;k<3;k++)e[k]*=1+f.body[k];if(f.bodyHalf)e[1]/=2}else if(f.boots&&/Helmet|Gloves|Boots/.test(i.slot))e[1]*=2;return{...i,d:e}}),
 plus=(s,f,it)=>{s.f[0]+=f.smith;(f.extra||[]).forEach(l=>defLine(l,s,false));(f.per||[]).forEach(([n,to,per,from,sl])=>{const x=it.find(i=>i.slot===sl)?.d;if(x)s.f[to]+=Math.floor(from.reduce((v,k)=>v+Math.round(x[k]||0),0)/per)*n});if(f.esBody)s.life+=f.esBody*(it.find(i=>i.slot==='Body Armour')?.d?.[2]||0);return s},
 a=plus(total(gear(o.items,F)),F,o.items);if(o.dm)Q.d=Q.d.map((x,i)=>x*(o.dm[i]||1));let b=plus(total(gear(W,Q)),Q,W);if(d)b=shift(b,d);
 if(F.small!==Q.small&&TR){const s=total([]),of=(f,ns,o2,at,k)=>ns.forEach(x=>{if(TR.get(x)?.k==='s')nodeInfo(o2,x,at).s.forEach(l=>defLine(grow(l,f-100),s,false))});if(Q.small)of(Q.small,ed.nodes.filter(x=>!o.skip.has(x)),{...o,...only(ed)},ed.attr);const t=total([]);if(F.small)o.nodes.forEach(x=>{if(TR.get(x)?.k==='s')nodeInfo(o,x).s.forEach(l=>defLine(grow(l,F.small-100),t,false))});for(const k in b)b[k]=Array.isArray(b[k])?b[k].map((v,i)=>v+s[k][i]-t[k][i]):b[k]+s[k]-t[k]}
 const sp=k=>st['Spec:'+k+'Inc']||0,R={},mv=(old,fo,fn,io,inn,ma=1,mb=1)=>{const x=(old||0)/ma/(1+io/100)+fn-fo;return Math.max(0,x*(1+inn/100)*mb)};
 const s0=st.Str||0,s1=(s0/F.att/(1+F.strI/100)+b.str-a.str)*(1+Q.strI/100)*Q.att;
 {const v=(k,d,i)=>st[k]==null?null:Math.round((st[k]/F.att/(1+F[i]/100)+b[d]-a[d])*(1+Q[i]/100)*Q.att);R.attr=[st.Str==null?null:Math.round(s1),v('Dex','dex','dexI'),v('Int','int','intI')]}
 R.life=st.Life<=1?st.Life||0:mv(st.Life,a.life+2*F.att2*s0,b.life+2*Q.att2*s1,sp('Life')+a.lifeI,sp('Life')+b.lifeI,F.life,Q.life);
 // A known total above gear times increases means more multipliers or situational bonuses are active; they scale the changes too.
 const hid=PN.map((k,i)=>{const fl=a.f[i]+(i===1?7:0)+(i===2?F.esLife*(st.Life||0):0),x=fl>0&&st[k]>0?st[k]/(fl*(1+(sp(k)+a.i[i])/100)*(F.d[i]||1)):1;return x>1.01&&x<2.5?x:1});
 R.p=PN.map((k,i)=>mv(st[k],a.f[i]+(i===2?F.esLife*(st.Life||0):0),b.f[i]+(i===2?Q.esLife*R.life:0),sp(k)+a.i[i],sp(k)+b.i[i],(F.d[i]||1)*hid[i],(Q.d[i]||1)*hid[i]));
 const fire=(it,ns,o2,at)=>{const s=total(it);ns.forEach(x=>{if(TR?.has(x))nodeInfo(o2,x,at).s.forEach(l=>defLine(l,s,false))});return[s.res[0],s.max[0]]};
 if(F.fireShare||F.fireMax||Q.fireShare||Q.fireMax){const x=fire(o.items,o.nodes,o),y=fire(W,ed?ed.nodes.filter(n=>!o.skip.has(n)):o.nodes,ed?{...o,...only(ed)}:o,ed?.attr);for(const i of[1,2]){a.res[i]+=x[0]*F.fireShare;b.res[i]+=y[0]*Q.fireShare;if(F.fireMax)a.max[i]+=x[1];if(Q.fireMax)b.max[i]+=y[1]}}
 R.res=RN.map((k,i)=>{let cur=st[k+'Resist']||0;const ov=st[k+'ResistOverCap']||0,cap=(ov>0?cur:75)+b.max[i]-a.max[i];let un=cur+ov;if(i===3&&F.chaos2)un/=2;un+=b.res[i]-a.res[i];if(i===3&&Q.chaos2)un*=2;return{v:Math.min(cap,un),un}});
 const mana=st.ManaUnreserved??st.Mana??0;
 R.pool=R.life*(1-Q.res/100)+R.p[2]+R.p[3];
 // Builds set to Low Life only count part of their life for the biggest hit survived, as Path of Building does.
 const lr=o.cfg.conditionLowLife&&st.LifeRecoverable>0&&st.LifeRecoverable<st.Life?st.LifeRecoverable/st.Life:1,life=(L0,S,t)=>{const l=L0*lr*(1-S.res/100),m=Math.min(.99,(S.mom+(t>0&&t<4?S.momE:0))/100);return(l+(m>0?Math.min(mana,l*m/(1-m)):0))/(1-Math.min(90,S.prev)/100)},
  pool=(L0,p,S,t)=>life(L0,S,t)+p[2]*(t===4?.5:1)+p[3],pen=(r,i)=>r>0?Math.max(0,r-(o.cfg['enemy'+RN[i]+'Pen']||0)):r,
  arm=(p,S,t)=>t?p[0]*S.arm[t-1]/100+p[1]*S.eva[t-1]/100:p[0]+(S.armEva?p[1]:0),resM=(res,S,t)=>(t?Math.max(.05,1-pen(res[t-1],t-1)/100):1)*S.taken*(t>0&&t<4?S.takenE:1),
  f=(L0,p,res,S)=>[0,1,2,3,4].map(t=>{const x=pool(L0,p,S,t)/resM(res,S,t);return Math.min(x*10,(x+Math.sqrt(x*x+.4*x*arm(p,S,t)))/2)});
 const p0=PN.map(k=>st[k]||0),r0=RN.map(k=>st[k+'Resist']||0),r1=R.res.map(x=>x.v),now=f(st.Life||0,p0,r0,F),nw=f(R.life,R.p,r1,Q),fix=['Physical',...RN].map((k,i)=>{const s=st[k+'MaximumHitTaken'];return s>0&&now[i]>0?s/now[i]:1});
 R.max=nw.map((x,i)=>x*fix[i]);
 // Evasion and deflection against this enemy's accuracy.
 const lvl=Math.min(100,Math.max(1,o.cfg.enemyLevel||82));let acc=ACC[lvl-1];const ev=(e,S)=>S.noEv?0:(x=>S.evBad?x*x/100:x)(Math.min(S.evMax,Math.max(0,100-Math.round((1-.95*e/(e+4*acc))*100)))),rate=(p,S)=>(S.deF+(p[1]*S.deE+p[0]*S.deA)/100)*(1+S.deI/100),dc=(x,S)=>{const c=x<1?0:Math.max(0,Math.min(95,100-Math.round(acc/(acc+x*.12)*150-50)));return S.deLucky?(1-(1-c/100)**2)*100:c};
 // Blind and similar effects lower the enemy's accuracy. The build's own evade and deflect chances show by how much.
 if(st.DeflectChance>0&&st.DeflectionRating>0||st.EvadeChance>0){const A0=acc,miss=k=>{acc=A0*k;return(st.DeflectChance>0&&st.DeflectChance<95?Math.abs(dc(st.DeflectionRating,F)-st.DeflectChance):0)+(st.EvadeChance>0&&st.EvadeChance<F.evMax?Math.abs(ev(p0[1],F)-st.EvadeChance):0)};let best=1,m=miss(1);for(const k of[.8,...Array.from({length:80},(_,i)=>1.2-i/100)]){const x=miss(k);if(x<m-1.01){m=x;best=k}}acc=A0*best}
 R.evade=Math.max(0,Math.min(Q.evMax,ev(R.p[1],Q)+(st.EvadeChance!=null?st.EvadeChance-ev(p0[1],F):0)));
 R.defR=Math.max(0,rate(R.p,Q)+(st.DeflectionRating!=null?st.DeflectionRating-rate(p0,F):0));R.defl=dc(R.defR,Q);R.prevent=Math.max(0,Math.min(100,40+Q.prev2));
 // Each layer for one hit of the given size: what gets through, and the total raw damage you can absorb on average.
 R.layers=hit=>[0,1,2,3,4].map(t=>{const a=arm(R.p,Q,t),after=1-Math.min(.9,a>0?a/(a+10*hit):0),m=resM(r1,Q,t)*after,P=pool(R.life,R.p,Q,t)*fix[t],d=1-R.defl/100*R.prevent/100,e=1-Math.min(.99,R.evade/100);
  return{pool:P,res:t?r1[t-1]:null,pen:t?r1[t-1]-pen(r1[t-1],t-1):0,arm:1-after,take:hit*m/fix[t],soft:hit*m/fix[t]*(1-R.prevent/100),a:P/m,b:P/m/d,c:P/m/d/e,max:R.max[t]}});
 {const L=R.layers(+o.hit||965);R.real=(L[0].c+L[1].c+L[2].c+L[3].c)/4}
 R.accK=1;const A=st.MainHandAccuracy,ee=o.cfg.enemyEvasion;if(A>0&&ee>0){const n=mv(A,a.acc+6*a.dex,b.acc+6*b.dex,a.accI,b.accI),hc=x=>Math.max(5,Math.min(100,Math.round(x*125/(x+ee*.3))));R.accK=hc(n)/hc(A)}
 return R}
function compare(o,ix,sw,BLANK,calc,fix,ed){const w=wear(o,sw);w.items=jewelsOn(o,w.items,ed);const oo={...o,org:null,...(ed?only(ed):{}),attrNow:ed?.attr,nodes:ed?ed.nodes.filter(x=>!o.skip.has(x)):o.nodes,items:w.items};
 const B0=o.sets?(o.sets.b0??=buffs({...o,...o.org,view:o.ws,oth:null,bo:null,nodes:o.nodes},o.items,o.nodes)):[],B=oo.bnow=buffs(oo,w.items,oo.nodes),q=buffDef(B0,B,treeDelta(o,ed)),D2=defence({...o,dm:q.m},w.items,q.d,ed);oo.accK=D2.accK;oo.now={Life:D2.life,EnergyShield:D2.p[2]};if(D2.attr)AK.forEach((k,i)=>{if(D2.attr[i]!=null)oo.now[k]=D2.attr[i]});
 const r=build(oo,ix,BLANK,calc,fix||undefined),c=calc(r.S);const rq=needs(oo,ix,w.items,oo.nodes,D2.attr),no=!o.norq&&rq?.stop.length?rq.stop[0]:'';if(no)c.tot=c.hit=0;return{S:r.S,pens:r.pens,trig:r.trig,cool:r.cool,av:r.av,rq,no,bufs:B,conds:r.conds,lv:r.lv,tot:c.tot,hit:c.hit,def:D2,off:w.off,items:w.items}}
const lineUsed=(o,l0,BLANK,l=bareJ(l0))=>!!(RADL.test(l)||SPEC.test(l)||/^You count as on Low Life$/i.test(l)||o.ctx?.k&&levelOf(l,o.ctx.k)>0||defLine(l,total([]),false)||o.ctx&&[1,3].includes(apply(l,{...o.ctx,seen:[]},JSON.parse(JSON.stringify(BLANK)),'')));
function counted(o,ix,it,BLANK){if(!o.ctx)build(o,ix,BLANK,null,{acc:100,spdM:0,s0:0,ccF:0,cdA:0,d:{}});const wep=!!it.w||/^Weapon/.test(it.slot||'')&&D.b.some(b=>it.head.includes(b.n)),arm=!!it.d?.some(x=>x>0),s=total([]),S=JSON.parse(JSON.stringify(BLANK)),c=o.ctx;return it.lines.map(bareJ).map(l=>it.t==='Jewel'&&RADL.test(l)||wep&&LOCAL.test(l)||defLine(l,s,arm)||SPEC.test(l)||/^You count as on Low Life$/i.test(l)||levelOf(l,o.skills[ix])>0||/^Allocates /i.test(l)||keyst(l)||TRIG[o.skills[ix].d.n]&&CDL.test(l)||c&&[1,3].includes(apply(l,{...c,seen:[]},S,''))?1:0)}
// ---- Export: the loaded build with your changes, as a Path of Building 2 code ----
const ASC='Infernalist:1Witch1,Blood Mage:2Witch2,Lich:3Witch3,Abyssal Lich:4Witch3b,Deadeye:1Ranger1,Pathfinder:2Ranger3,Titan:1Warrior1,Warbringer:2Warrior2,Smith of Kitava:3Warrior3,Stormweaver:1Sorceress1,Chronomancer:2Sorceress2,Disciple of Varashta:3Sorceress3,Amazon:1Huntress1,Spirit Walker:2Huntress2,Ritualist:3Huntress3,Tactician:1Mercenary1,Witchhunter:2Mercenary2,Gemling Legionnaire:3Mercenary3,Martial Artist:1Monk1,Invoker:2Monk2,Acolyte of Chayula:3Monk3,Oracle:1Druid1,Shaman:2Druid2'.split(',').reduce((o,x)=>{const m=x.match(/^(.*):(\d)(.*)$/);o[m[1]]=[m[2],m[3]];return o},{});
// The text Path of Building reads for one item. k says where each line came from.
function itemText(it,k=it.k||[]){const c=catOf(it),base=it.u||it.head.includes(' | ')&&!c?it.head.split(' | ')[1]:c?.n||it.name,rar=(it.rar||(it.u?'Unique':'Rare')).toUpperCase(),one=rar==='NORMAL'||rar==='MAGIC',top=[],low=[];
 it.lines.forEach((l,i)=>{const s=k[i]||'';(/^(rune|enchant|implicit)$/.test(s)?top:low).push((s&&s!=='implicit'?`{${s}}`:'')+l)});
 return['Rarity: '+rar,...(one?[it.name.includes(base)?it.name:base]:[it.name===base?'Custom Item':it.name,base]),...(it.q?['Quality: '+it.q]:[]),...(it.sk?['Sockets: '+Array(it.sk).fill('S').join(' '),...(it.rn?.some(Boolean)?Array.from({length:it.sk},(_,i)=>'Rune: '+(it.rn[i]||'None')):[])]:[]),...(it.rq>1?['LevelReq: '+it.rq]:[]),...(it.rad?['Radius: '+it.rad]:[]),...(it.lim?['Limited to: '+it.lim]:[]),'Implicits: '+top.length,...top,...low].join('\n')}
async function encode(x){const b=new Uint8Array(await new Response(new Blob([x]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_')}
async function exportCode(o,sw,ed,r0,r1,kindsOf,alt=[],raw){const doc=new DOMParser().parseFromString(o.src,'text/xml'),R=doc.documentElement,I=one(R,'Items'),B=one(R,'Build'),at=(e,k)=>e?.getAttribute(k)??'',mk=(p,t,a)=>{const e=doc.createElement(t);for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e};
 const set=pick(I,'ItemSet',at(I,'activeItemSet')),put=(slot,id,ws=o.ws)=>{if(/^Jewel:/.test(slot)){const T=one(R,'Tree'),sp=kids(T,'Spec')[(+at(T,'activeSpec')||1)-1],S=one(sp,'Sockets')||mk(sp,'Sockets',{}),n=slot.slice(6),e=kids(S,'Socket').find(x=>at(x,'nodeId')===n);if(e)e.setAttribute('itemId',id);else mk(S,'Socket',{nodeId:n,itemId:id});return}const n=/^Weapon/.test(slot)?slot+SUF[ws]:slot,s=kids(set,'Slot').find(x=>at(x,'name')===n)||mk(set,'Slot',{name:n});s.setAttribute('itemId',id)};
 let id=Math.max(0,...kids(I,'Item').map(e=>+at(e,'id')||0));const w=wear(o,sw);
 for(const[ws,L,off]of[[o.ws,sw,w.off],...alt]){for(const slot in L){const it=L[slot];if(!it){put(slot,0,ws);continue}const own=it.x&&kids(I,'Item').find(e=>at(e,'id')===it.x&&item(e).name===it.name);if(own){put(slot,it.x,ws);continue}const e=doc.createElement('Item');e.setAttribute('id',++id);e.appendChild(doc.createTextNode('\n'+itemText(it,kindsOf(it))+'\n'));I.insertBefore(e,kids(I,'ItemSet')[0]||null);put(slot,id,ws)}if(off)put('Weapon 2',0,ws)}
 if(ed){const T=one(R,'Tree'),sp=kids(T,'Spec')[(+at(T,'activeSpec')||1)-1],has=new Set(ed.nodes);kids(sp,'URL').forEach(e=>e.remove());sp.setAttribute('nodes',ed.nodes.join(','));const wn=ed.wsn||o.wsn;for(const n of['1','2','3']){const L=Object.keys(wn).filter(x=>wn[x]===n&&has.has(x)),e=one(sp,'WeaponSet'+n)||L.length&&mk(sp,'WeaponSet'+n,{});if(e)e.setAttribute('nodes',L.join(','))}
  const a=ASC[ed.asc];if(a&&ed.asc!==o.asc){sp.setAttribute('ascendClassId',a[0]);sp.setAttribute('ascendancyInternalId',a[1]);B.setAttribute('ascendClassName',ed.asc)}
  one(sp,'Overrides')?.remove();const O=mk(sp,'Overrides',{});for(const n in ed.vars||{})if(has.has(n))mk(O,'VariantOverride',{effectId:ed.vars[n],nodeId:n});const g=k=>Object.keys(ed.attr||{}).filter(n=>has.has(n)&&ed.attr[n]===k).join(',');mk(O,'AttributeOverride',{strNodes:g('str'),dexNodes:g('dex'),intNodes:g('int')})}
 if(o.ge){swapSup(groupsOf(R),o.ge);R.querySelectorAll('[data-j]').forEach(x=>x.removeAttribute('data-j'))}
 // Path of Building works its numbers out again. These keep the code usable here as well.
 if(Object.keys(sw).length||ed||alt.length||o.ge){const D=r1.def,st=o.st,q=r0.tot>0?r1.tot/r0.tot:1,h=r0.hit>0?r1.hit/r0.hit:1,v={Life:D.life,Armour:D.p[0],Evasion:D.p[1],EnergyShield:D.p[2],Ward:D.p[3],EvadeChance:D.evade,DeflectionRating:D.defR,DeflectChance:D.defl,AverageDamage:(st.AverageDamage||0)*h,AverageHit:(st.AverageHit||0)*h,TotalDPS:(st.TotalDPS||0)*q,CombinedDPS:(st.CombinedDPS||0)*q,Speed:(st.Speed||0)*q/h};for(const t of['Ignite','Bleed','Poison'])v[t+'DPS']=(st[t+'DPS']||0)*q;RN.forEach((n,i)=>v[n+'Resist']=D.res[i].v);['Physical',...RN].forEach((n,i)=>v[n+'MaximumHitTaken']=D.max[i]);
  kids(B,'PlayerStat').forEach(e=>{const k=at(e,'stat');if(k in v)e.setAttribute('value',+(+v[k]).toFixed(4))})}
 const x=new XMLSerializer().serializeToString(doc);return raw?x:encode(x)}
return{supOf,supId:n=>SP?.s.find(x=>x.n===n)?.id,supFor,
 // The part of a support that only counts in some situation, in words.
 supWhen:id=>{const x=(D.u[id]?.m||[]).filter(m=>m[0]==='x');return x.length?`${x.map(m=>`${m[1]<0?'−':'+'}${Math.abs(m[1])}% ${m[2]==='s'?'speed':'damage'} ${m[5]}`).join(', ')}. Switch it on or off in Conditions.`:''},isTrig:n=>TRIG[n],wtOf:(id,n)=>(D.s[id]||D.sn[n])?.wt,grantLv,skillId:n=>D.sn[n]?.id,needs,itemReq,jewelSlots,skipOf,buffNames:()=>[...BF.values()],
 // How many allocated passives a radius jewel reaches from its socket.
 reach:(o,ed,slot,it)=>{const ns=ed?ed.nodes.filter(x=>!o.skip.has(x)):o.nodes,w=ns.flatMap(x=>TR.get(x)?.a?nodeInfo(o,x,ed?.attr).s:[]).reduce((s,l)=>s+ +(l.match(/^Non-Unique Time-Lost Jewels have ([\d.]+)% increased Radius/i)?.[1]||0),0),r=inRadius(slot.slice(6),ns,it,w);return[r.s.length,r.n.length]},catOf,node:x=>TR?.get(x),weapon,itemText,encode,exportCode,rarityOf,plate,parse,build,tree,nodeInfo,nodeOf:x=>TR?.get(x),gear,fromCat,typed,paste,slotsFor,fitsSlot,wear,defence,compare,counted,lineUsed}})();
