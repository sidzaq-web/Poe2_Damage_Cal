// Makes the file the in-game Build Planner reads. Format: https://www.pathofexile.com/developer/docs/game#buildplanner
// It is made from the same Path of Building text as "Copy PoB code", so gear and passive changes are included.
const Planner=(()=>{let I,dl=null;const load=()=>I??=fetch('ids.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(e=>{I=null;throw e});
const at=(e,k)=>e?.getAttribute(k)??'',kids=(e,t)=>e?[...e.children].filter(x=>x.tagName===t):[],one=(e,t)=>kids(e,t)[0],pick=(e,t,id)=>kids(e,t).find(x=>at(x,'id')===id)||one(e,t),nums=e=>(at(e,'nodes').match(/\d+/g)||[]);
async function make(xml,name){const D=await load(),R=new DOMParser().parseFromString(xml,'text/xml').documentElement,T=one(R,'Tree'),sp=kids(T,'Spec')[(+at(T,'activeSpec')||1)-1]||one(T,'Spec'),B=one(R,'Build'),K=one(R,'Skills'),IT=one(R,'Items'),out={name,author:'PoE2 damage calculator'};
 const asc=at(sp,'ascendancyInternalId')||D.a[at(B,'ascendClassName')];if(asc&&asc!=='None')out.ascendancy=asc;
 const ws={};for(const n of['1','2','3'])for(const x of nums(one(sp,'WeaponSet'+n)))ws[x]=+n;
 // The game only knows weapon sets 1 and 2 here.
 const both=[],own=[],seen=new Set();for(const x of nums(sp)){const id=D.p[x];if(!id||seen.has(id)||ws[x]===3)continue;seen.add(id);ws[x]?own.push({id,weapon_set:ws[x]}):both.push({id})}
 // A passive anointed on the amulet is not part of the tree in Path of Building.
 const set=pick(IT,'ItemSet',at(IT,'activeItemSet')),am=kids(set,'Slot').find(s=>at(s,'name')==='Amulet'),txt=am&&kids(IT,'Item').find(i=>at(i,'id')===at(am,'itemId'))?.textContent||'';
 for(const m of txt.matchAll(/^(?:\{[^}]*\})*Allocates (.+?)\s*$/gm)){const id=D.n[m[1]];if(id&&!seen.has(id)){seen.add(id);both.push({id})}}
 out.passives=[...both,...own.sort((a,b)=>a.weapon_set-b.weapon_set)];out.skills=[];
 for(const g of kids(pick(K,'SkillSet',at(K,'activeSkillSet')),'Skill')){if(at(g,'enabled')==='false')continue;
  const L=kids(g,'Gem').filter(x=>at(x,'enabled')!=='false').map(x=>({id:/^Metadata\//.test(at(x,'gemId'))?at(x,'gemId'):D.g[at(x,'skillId')],s:/^Support/.test(at(x,'skillId'))||/\/SupportGem/.test(at(x,'gemId'))})).filter(x=>x.id),A=L.filter(x=>!x.s),S=L.filter(x=>x.s);
  const main=A[(+at(g,'mainActiveSkill')||1)-1]||A[0];if(!main)continue;
  for(const a of[main,...A.filter(x=>x!==main)]){const e={id:a.id};if(a===main&&S.length)e.support_skills=S.map(x=>({id:x.id}));out.skills.push(e)}}
 return out}
const CT=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});
// A zip holding one file as it is. Claude does not let a page save a .build file directly, but a zip is fine.
function zip(name,text){const E=new TextEncoder(),n=E.encode(name),d=E.encode(text);let c=~0;for(const b of d)c=CT[(c^b)&255]^c>>>8;c=~c>>>0;const t=new Date(),dt=(t.getFullYear()-1980)<<9|(t.getMonth()+1)<<5|t.getDate(),tm=t.getHours()<<11|t.getMinutes()<<5|t.getSeconds()>>1;
 const rec=(sig,L)=>{const b=[];for(const[v,s]of[[sig,4],...L])for(let i=0;i<s;i++)b.push(v>>>8*i&255);return new Uint8Array(b)},com=[[20,2],[0x800,2],[0,2],[tm,2],[dt,2],[c,4],[d.length,4],[d.length,4],[n.length,2],[0,2]];
 const h=rec(0x04034b50,com),z=rec(0x02014b50,[[20,2],...com,[0,2],[0,2],[0,2],[0,4],[0,4]]),o=h.length+n.length+d.length;return new Blob([h,n,d,z,n,rec(0x06054b50,[[0,2],[0,2],[1,2],[1,2],[z.length+n.length,4],[o,4],[0,2]])],{type:'application/zip'})}
const file=n=>n.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').replace(/[. ]+$/,'').slice(0,80)||'Build';
// kind is build or json. Gives back the name of the saved file.
async function save(xml,name,kind){const text=JSON.stringify(await make(xml,name),null,2)+'\n',base=file(name);if(globalThis.Desk)return Desk.save(base,text,kind==='json');
 if(dl){const f=kind==='json'?base+'.json':base+'.zip';await dl.save({filename:f,data:kind==='json'?text:zip(base+'.build',text)});return f}
 const a=document.createElement('a'),f=base+(kind==='json'?'.json':'.build');a.href=URL.createObjectURL(new Blob([text],{type:kind==='json'?'application/json':'application/octet-stream'}));a.download=f;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return f}
window.claude?.use?.('downloads').then(d=>dl=d).catch(()=>{});
return{make,save,zip}})();
