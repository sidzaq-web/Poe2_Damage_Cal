// Extras for the desktop app, which has a Rust side that can do what a web page cannot. In a browser window.Desk stays empty.
globalThis.Desk=(()=>{const run=window.__TAURI__?.core?.invoke;if(!run)return null;
// Links to poe.ninja open in the normal browser.
document.addEventListener('click',e=>{const a=e.target.closest?.('a[target=_blank]');if(!a)return;e.preventDefault();run('open_link',{url:a.href}).catch(()=>{})});
return{isLink:t=>/^(?:https?:\/\/)?(?:www\.)?(?:pobb\.in\/[\w-]+|poe2?\.ninja\/(?:poe2\/)?pob\/[\w-]+|maxroll\.gg\/poe2\/pob\/[\w-]+|pob\.codes\/b\/[\w-]+|poe2db\.tw\/pob\/[\w-]+|pastebin\.com\/\w+|rentry\.co\/\w+)\/?(?:[?#]\S*)?$/i.test(String(t).trim()),
 // Gives back the build code behind a link.
 link:t=>run('load_link',{link:String(t).trim()}).catch(e=>{throw Error(typeof e==='string'?e:'The build could not be loaded.')}),
 // Saves a Build Planner file where the game looks for it, or a .json in Downloads.
 save:(name,text,json)=>run('save_build',{name,text,json})}})();
