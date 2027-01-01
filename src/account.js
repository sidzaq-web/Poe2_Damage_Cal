// Saved builds and log in. Three places can hold builds:
//  claude: the page is open in Claude, so the person is already signed in and builds go to their private part of its database
//  web: the site has log in settings in config.js, so people log in with Google
//  local: this browser only, always available
const Acct=(()=>{let X,$=i=>document.getElementById(i),mode='local',P=null,user=null,mine=[],busy=false,sure=null,note='',loading=false,failed=false;
const MAX=240000,esc=s=>X.esc(s),box=()=>X.local(),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const signed=()=>!!(P&&user),order=L=>[...L].sort((a,b)=>(b.at||0)-(a.at||0)),same=(L,n)=>L.find(b=>String(b.name).toLowerCase()===n.toLowerCase());
const home=()=>signed()?mine:box(),when=t=>{const d=new Date(+t);return isNaN(d)||!t?'':d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})};
function why(e){const c=String(e?.code||'');
 if(/popup-closed|cancelled-popup|user-cancelled/.test(c))return'Log in was cancelled.';
 if(/popup-blocked/.test(c))return'Your browser blocked the log in window. Allow pop-ups for this site and try again.';
 if(/unauthorized-domain/.test(c))return'This web address is not allowed to log in yet. The site owner must add it in Firebase under Authorized domains.';
 if(/operation-not-allowed|configuration-not-found/.test(c))return'Google log in is not switched on in Firebase yet.';
 if(/network|unavailable/.test(c))return'No connection to your account right now. Try again in a moment.';
 if(/permission|invalid_argument|not_granted|revoked|unauthenticated/.test(c))return'Your account did not accept that. Reload the page and try again.';
 if(/quota|exhausted/.test(c))return'Storage is full. Delete an old build and try again.';
 return e?.say||'Something went wrong. Try again.'}
function row(b,where){const id=esc(b.id),k=where+':'+b.id;return`<li><div><b>${esc(b.name)}</b><small>${[b.info,b.dps>0?X.fmt(+b.dps)+' DPS':'',when(b.at)].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}</small></div><div class="row"><button data-o="${where}" data-id="${id}">Open</button>${where==='local'&&signed()?`<button data-mv="${id}">Move to account</button>`:''}<button data-rm="${where}" data-id="${id}"${sure===k?' class="rmy"':''}>${sure===k?'Yes, delete':'Delete'}</button></div></li>`}
function draw(){const L=box(),n=(signed()?mine.length:0)+L.length;
 $('mb').textContent='My builds'+(n?` (${n})`:'');$('lin').hidden=mode!=='web';$('lin').textContent=user?'Log out':'Log in';$('lin').disabled=busy;
 $('awho').textContent=!signed()?'':mode==='claude'?'Signed in with Claude':'Logged in as '+user.name;
 const nm=$('bn').value.trim();$('save').textContent=nm&&same(home(),nm)?'Replace':'Save';$('save').disabled=busy;$('msg2').textContent=note;
 $('bwhere').textContent=signed()?(mode==='claude'?'Saves to your Claude account. Only you can see your builds.':'Saves to your account. Only you can see your builds.'):mode==='web'?'You are not logged in, so this saves in this browser only. Log in to open your builds on any device.':'Saves in this browser only.';
 $('blog').hidden=!(mode==='web'&&!user);$('blog').disabled=busy;
 $('list').innerHTML=(signed()?`<h3>In your account</h3>${mine.length?`<ul>${order(mine).map(b=>row(b,'acct')).join('')}</ul>`:`<p class="dim">${loading?'Loading your builds…':failed?'Your builds could not be loaded. Reload the page to try again.':'No builds saved yet.'}</p>`}`:'')+(L.length?`<h3>In this browser</h3><ul>${order(L).map(b=>row(b,'local')).join('')}</ul>`:signed()?'':'<p class="dim">No builds saved yet.</p>')}
const say=t=>{note=t;draw()};
async function run(f){if(busy)return;busy=true;draw();try{await f()}catch(e){note=why(e)}busy=false;draw()}
async function put(b){await P.put(b.id,(({name,at,dps,info,body})=>({name,at,dps,info,body}))(b));mine=[b,...mine.filter(x=>x.id!==b.id)]}
// Saves the build on screen under a name, in the account when signed in.
async function keepAs(name){const g=await X.grab(),body=JSON.stringify(g.body),acct=signed(),old=same(home(),name),b={id:old?.id||uid(),name,at:Date.now(),dps:Number.isFinite(g.dps)?g.dps:0,info:String(g.info).slice(0,120),body};
 if(new Blob([body]).size>MAX)throw{say:'This build is too big to save. Delete some items you do not use and try again.'};
 if(acct)await put(b);else if(!X.setLocal([b,...box().filter(x=>x.id!==b.id)]))throw{say:'This browser blocks saving. Copy the PoB code in the Gear tab instead.'};
 X.saved(b.id,name);draw();return(old?'Replaced ':'Saved ')+name+(acct?' in your account.':' in this browser.')}
function save(){const name=$('bn').value.trim().slice(0,60);if(!name){say('Type a name first.');$('bn').focus();return}
 return run(async()=>{note=await keepAs(name)})}
// Asks what to do with the build on screen before another one takes its place. Gives back true to go on.
function ask(){if($('lw').open)return Promise.resolve(false);return new Promise(done=>{const d=$('lw'),nm=$('lwn'),say=t=>$('lwm').textContent=t,label=()=>{const n=nm.value.trim(),old=n&&same(home(),n);$('lws').textContent=old?'Replace it and load':'Save and load';say(old?`You already have a build called ${old.name}. Saving replaces it.`:'')};let ok=false,work=false;
 $('lwi').textContent=X.what();$('lwp').textContent=signed()?'It will be saved in your account.':'It will be saved in this browser.';nm.value=X.name();label();nm.oninput=label;nm.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('lws').click()}};
 $('lws').onclick=async()=>{if(work)return;const n=nm.value.trim().slice(0,60);if(!n){say('Type a name first.');nm.focus();return}work=true;$('lws').disabled=true;try{await keepAs(n);ok=true}catch(e){say(why(e))}work=false;$('lws').disabled=false;if(ok)d.close()};
 $('lwr').onclick=()=>{if(!work){ok=true;d.close()}};$('lwc').onclick=()=>{if(!work)d.close()};d.oncancel=e=>{if(work)e.preventDefault()};d.onclose=()=>done(ok);d.showModal();$('lws').focus()})}
function show(focus){sure=null;note='';$('bn').value=X.name();draw();$('bd').showModal();if(focus){$('bn').focus();$('bn').select()}}
const log=()=>run(async()=>{if(user){await P.logout();note='Logged out.'}else{await P.login();note=''}});
async function click(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset,find=w=>(w==='acct'?mine:box()).find(x=>x.id===d.id);
 if(d.o){const x=find(d.o);if(x)run(async()=>{let o;try{o=JSON.parse(x.body)}catch{throw{say:'That build is damaged and cannot be opened.'}}await X.open(o,x.name,x.id);$('bd').close();scrollTo(0,0)})}
 else if(d.rm){const k=d.rm+':'+d.id;if(sure!==k){sure=k;draw();$('list').querySelector('.rmy')?.focus();return}sure=null;const x=find(d.rm);if(x)run(async()=>{if(d.rm==='acct'){await P.del(x.id);X.gone(x.id);mine=mine.filter(y=>y.id!==x.id)}else{X.setLocal(box().filter(y=>y.id!==x.id));X.gone(x.id)}note='Deleted '+x.name+'.'})}
 else if(d.mv){const x=box().find(y=>y.id===d.mv);if(x)run(async()=>{const nm=same(mine,x.name)?(x.name.slice(0,48)+' (browser)'):x.name;await put({...x,id:uid(),name:nm});X.setLocal(box().filter(y=>y.id!==x.id));note='Moved '+x.name+' to your account.'})}}
async function claude(){const c=window.claude;if(!c?.use)return false;const[db,u]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!u)return true;const id=await u.id();if(!id||await u.can('data.write')===false)return true;
 const col=db.collection('data/users/'+id);mode='claude';user={id};loading=true;P={put:(i,b)=>col.doc(i).set(b),del:i=>col.doc(i).delete()};
 const t=setTimeout(()=>{if(loading){loading=false;failed=true;draw()}},10000);
 col.onSnapshot(s=>{if(!s.metadata.fromCache||s.docs.length){loading=failed=false;clearTimeout(t)}mine=s.docs.map(d=>({...d.data(),id:d.id})).filter(b=>typeof b.body==='string');draw()},()=>{clearTimeout(t);loading=false;failed=true;draw()});draw();return true}
async function web(){if(window.Desk||!window.LOGIN?.apiKey||!/^https?:$/.test(location.protocol))return;const F=await import('./firebase.js');
 P=F.start(window.LOGIN,async u=>{user=u;mine=[];failed=false;loading=!!u;draw();if(!u)return;try{const L=await P.list();if(user!==u)return;mine=L}catch{failed=true}loading=false;draw()});mode='web';draw()}
function init(x){X=x;$('sv').onclick=()=>show(true);$('mb').onclick=()=>show();$('lin').onclick=()=>{if(!user)show();log()};$('blog').onclick=log;$('save').onclick=save;$('bx').onclick=()=>$('bd').close();
 $('bn').addEventListener('input',()=>{note='';draw()});$('bn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();save()}});$('list').addEventListener('click',click);$('bd').addEventListener('click',e=>{if(e.target===$('bd'))$('bd').close()});
 draw();claude().then(c=>c||web()).catch(()=>draw())}
return{init,draw,ask}})();
