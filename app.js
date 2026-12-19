'use strict';
const $=id=>document.getElementById(id);
const desktop=location.hostname==='127.0.0.1' && location.port==='18461';
const repo='pocket-topics-data', key='pocket-topics.v1.';
const owner=location.hostname.split('.')[0];
const endpoint='https://api.github.com/repos/'+owner+'/'+repo;
const read=(k,d)=>JSON.parse(localStorage.getItem(key+k)??JSON.stringify(d));
const write=(k,v)=>localStorage.setItem(key+k,JSON.stringify(v));
let items=read('items',[]),edit=null,busy=false,timer,info='',auth='',rerun=false;
const uid=()=>crypto.randomUUID();
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2600)}
function setStatus(short,long){$('status').textContent=short;info=long;$('details').textContent=long}
function showAuth(){
 $('auth').hidden=desktop||!!auth;$('logout').hidden=!auth;$('retry').hidden=!desktop&&!auth;
}
function store(next){
 try{write('items',next);items=next;return true}catch{toast('本机空间不足，请先导出备份');return false}
}
function txt(tag,value){const el=document.createElement(tag);el.textContent=value;return el}
function render(){
 const q=$('query').value.toLowerCase().trim(),f=$('filter').value;
 $('filterName').textContent=f||'全部选题';
 const rows=items.filter(x=>!x.deleted&&(!f||x.type===f)&&(x.title+' '+x.idea).toLowerCase().includes(q)).sort((a,b)=>b.updated-a.updated);
 $('count').textContent=rows.length;
 const list=$('list');list.replaceChildren();
 if(!rows.length){
 const p=txt('p',q||f?'没有匹配的选题':'还没有选题，先记下一个念头吧。');p.className='empty';list.append(p)
 }
 for(const x of rows){
 const card=document.createElement('article'),m=document.createElement('div');m.className='meta';
 const change=txt('button','编辑'),del=txt('button','删除');
 change.onclick=()=>{if(($('title').value||$('idea').value)&&!confirm('放弃当前输入，编辑这条选题？'))return;
 edit=x.id;$('title').value=x.title;$('idea').value=x.idea;$('type').value=x.manual?x.type:'';draft();$('title').focus();window.scrollTo(0,0)};
 del.onclick=()=>{if(confirm('删除「'+x.title+'」？')){if(saveItem({...x,deleted:true,title:'',idea:'',type:''})&&edit===x.id)clearForm()}};
 m.append(txt('span',x.type),txt('time',new Date(x.updated).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})),change,del);
 card.append(txt('h3',x.title));if(x.idea)card.append(txt('p',x.idea));card.append(m);list.append(card)
 }
}
function draft(){
 const title=$('title').value,idea=$('idea').value,type=$('type').value;
 $('tag').textContent=type||'✧ '+(title.trim()||idea.trim()?classify(title,idea,items):'自动分类');
 $('save').disabled=!title.trim();$('save').textContent=edit?'保存修改':'记下来';$('cancel').hidden=!edit;
 $('help').textContent=edit?'编辑选题':type?'已手动选择':title.trim()?'已匹配，可点类型修改':'只写选题也能保存';
 try{write('draft',{title,idea,type,edit})}catch{toast('本机无法存草稿')}
}
function clearForm(){edit=null;$('entry').reset();draft()}
function merge(...sets){
 const data=new Map();
 for(const x of sets.flat()){
 if(!x||typeof x.id!=='string'||!Number.isSafeInteger(x.updated)||typeof x.title!=='string'||typeof x.idea!=='string'||(!x.deleted&&!types.includes(x.type)))throw Error('format');
 const old=data.get(x.id);
 if(!old||old.updated<x.updated||old.updated===x.updated&&old.rev<x.rev)data.set(x.id,x);
 }
 return [...data.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
}
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x.rev===b[i].rev);
function saveItem(x){
 x.rev=uid();x.updated=Math.max(Date.now(),(items.find(i=>i.id===x.id)?.updated||0)+1);
 if(!store(merge(items,read('items',[]),[x])))return false;
 $('query').value='';$('filter').value='';render();toast(x.deleted?'已删除':'已保存在本机');sync();return true
}
for(const name of types){for(const id of ['type','filter'])$(id).add(new Option(name,name))}
const saved=read('draft',{});edit=saved.edit||null;
for(const id of ['title','idea','type']){$(id).value=saved[id]||'';$(id).oninput=draft}
$('query').oninput=render;$('filter').onchange=render;$('cancel').onclick=clearForm;
$('title').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('idea').focus()}};
$('idea').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing)$('entry').requestSubmit()};
$('entry').onsubmit=e=>{e.preventDefault();const title=$('title').value.trim(),idea=$('idea').value.trim(),manual=!!$('type').value;
 if(title&&saveItem({id:edit||uid(),title,idea,type:$('type').value||classify(title,idea,items),manual}))clearForm()};
$('settings').onclick=()=>{$('details').textContent=info;showAuth();$('panel').showModal()};
$('close').onclick=()=>{$('token').value='';$('panel').close()};
$('backup').onclick=()=>{
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(items.filter(x=>!x.deleted),null,2)],{type:'application/json'}));
 link.download='选题本-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
};
async function request(url,options){
 const r=await fetch(url,{...options,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(22000)});
 if(!r.ok)throw Error(String(r.status));return r.json()
}
async function api(path,token,body){
 return request(endpoint+path,{method:body?'PUT':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})
}
function encode(data){let s='';for(const c of new TextEncoder().encode(JSON.stringify(data)))s+=String.fromCharCode(c);return btoa(s)}
async function exchange(local){
 if(desktop)return (await request('/bridge',{method:'POST',headers:{'Content-Type':'application/json','X-Topics':'sync'},body:JSON.stringify(local)})).items;
 const token=auth;
 const meta=await api('',token);if(!meta.private||meta.owner.login.toLowerCase()!==owner)throw Error('private');
 const path='/contents/topics.json',file=await api(path,token);
 if(!file.content)throw Error('format');
 const remote=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))));
 const union=merge(remote,local);
 if(!same(union,merge(remote))){
 if(token!==auth)throw Error('401');
 const content=encode(union);if(content.length>1300000)throw Error('size');
 await api(path,token,{message:'Sync topics',content,sha:file.sha})
 }
 return union
}
async function sync(){
 if(busy){rerun=true;return}
 if(!desktop&&!auth){setStatus('连接同步','当前只存在此设备。连接后会合并本机与私有库的选题。');return}
 busy=true;const local=items;setStatus('同步中','正在检查私有选题库…');
 try{
 let result;for(let i=0;i<3;i++){try{result=await exchange(local);break}catch(e){if(e.message!=='409'||i===2)throw e}}
 if(!desktop&&!auth)return;
 const updated=merge(result,items,read('items',[]));
 if(!same(items,updated)){if(!store(updated))throw Error('size');render()}
 if(!same(updated,merge(result)))rerun=true;
 setStatus('已同步','上次同步成功于 '+new Date().toLocaleTimeString()+'。数据保存在 GitHub 私有仓库。')
 }catch(e){
 const reason=({'401':'令牌已失效，请断开后重新授权。','403':'检查仓库 Contents 读写权限或稍后再试。','404':'找不到私有库，请检查令牌授权范围。','private':'已停止同步，请确认仓库是私有的。','format':'云端数据格式异常，已停止写入。','size':'数据容量不足，先导出备份。'})[e.message];
 setStatus('待同步',reason||'暂时无法连接，选题仍在本机。保持应用打开将自动重试。')
 }finally{busy=false;if(rerun){rerun=false;setTimeout(sync,500)}}
}
// Keep the dedicated device authorization separate from exported notes.
function vault(mode,value){
 return new Promise((resolve,reject)=>{
 const r=indexedDB.open('pocket-topics-device',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('auth');
 r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('auth','readwrite'),s=t.objectStore('auth');
 const action=mode==='save'?s.put(value,'session'):mode==='forget'?s.delete('session'):s.get('session');
 t.oncomplete=()=>{db.close();resolve(action.result)};t.onabort=()=>reject(t.error)}
 })
}
async function remember(token){
 const k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(token));
 await vault('save',{k,iv,data})
}
$('connect').onclick=async()=>{
 const v=$('token').value.trim();if(!v.startsWith('github_pat_')){$('details').textContent='请使用 GitHub 细粒度令牌。';return}
 $('connect').disabled=true;
 try{
 const meta=await api('',v);if(!meta.private||meta.owner.login.toLowerCase()!==owner)throw Error();
 await api('/contents/topics.json',v);await remember(v);auth=v;$('token').value='';showAuth();await sync()
 }catch{$('details').textContent='连接失败，请检查网络、私有库和令牌授权。'}finally{$('connect').disabled=false}
};
$('retry').onclick=sync;
$('logout').onclick=async()=>{await vault('forget');auth='';showAuth();setStatus('连接同步','已断开，记录保留在这台设备上。')};
window.addEventListener('storage',e=>{if(e.key===key+'items'){items=merge(items,read('items',[]));render()}});
async function start(){
 draft();render();
 if(!desktop)try{const v=await vault('get');if(v)auth=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:v.iv},v.k,v.data))}catch{toast('请重新连接同步')}
 sync();showAuth();setInterval(()=>{if(!document.hidden&&!busy)sync()},15000);
 window.addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('尚未缓存离线页面'))
}
start();
