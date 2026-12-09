'use strict';
const $ = (id) => document.getElementById(id);
const KEY = 'rabbit-newtab-v1';
const uid = () => crypto.randomUUID();
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const defaults = () => ({version:1,name:'兔子',wallpaper:{kind:'builtin',provider:'custom'},theme:'dark',scene:'forest',customWallpaper:'',brightness:60,engine:'bing',note:'',categories:[{id:'work',name:'工作',icon:'case'},{id:'inspire',name:'灵感',icon:'spark'},{id:'life',name:'生活',icon:'play'}],sites:[
  {id:'blog',name:'我的博客',url:'https://wintbun.github.io/',category:'life',brand:'rabbit'},
  {id:'github',name:'GitHub',url:'https://github.com/',category:'work',brand:'github'},
  {id:'chatgpt',name:'ChatGPT',url:'https://chatgpt.com/',category:'work',brand:'chatgpt'},
  {id:'notion',name:'Notion',url:'https://www.notion.so/',category:'work',brand:'notion'},
  {id:'bilibili',name:'哔哩哔哩',url:'https://www.bilibili.com/',category:'life',brand:'bilibili'},
  {id:'youtube',name:'YouTube',url:'https://www.youtube.com/',category:'life',brand:'youtube'},
  {id:'gmail',name:'Gmail',url:'https://mail.google.com/',category:'work',brand:'gmail'},
  {id:'figma',name:'Figma',url:'https://www.figma.com/',category:'inspire',brand:'figma'},
  {id:'red',name:'小红书',url:'https://www.xiaohongshu.com/',category:'inspire',brand:'red'},
  {id:'zhihu',name:'知乎',url:'https://www.zhihu.com/',category:'inspire',brand:'zhihu'},
  {id:'douban',name:'豆瓣',url:'https://www.douban.com/',category:'life',brand:'douban'}
],todos:[],timer:{minutes:25,remaining:1500,endAt:null,running:false},sessions:{day:'',count:0}});
function safeUrl(value) {
  const text=String(value).trim();
  if(!text || /^(javascript|data|file|chrome|edge|vbscript):/i.test(text)) return null;
  try {const u=new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text)?text:'https://'+text);return ['http:','https:'].includes(u.protocol)&&u.hostname.includes('.')&&!u.username&&!u.password?u.href:null;} catch{return null;}
}
function normalize(raw) {
  if(!raw || raw.version!==1 || !Array.isArray(raw.sites)||!Array.isArray(raw.categories)||!Array.isArray(raw.todos)) throw Error('不是有效的兔子起始页备份');
  if(raw.sites.length>500||raw.categories.length>50||raw.todos.length>500)throw Error('备份内容超过上限');
  const d=defaults();
  const groups=new Set();
  d.categories=raw.categories.map(c=>{if(!c || typeof c.id!=='string'||!c.id||c.id==='all'||groups.has(c.id)||typeof c.name!=='string'||!c.name.trim())throw Error('分类数据无效');groups.add(c.id);return{id:c.id.slice(0,80),name:c.name.trim().slice(0,12),icon:['case','spark','play','grid','home','leaf'].includes(c.icon)?c.icon:'grid'};});
  const ids=new Set();
  d.sites=raw.sites.map(s=>{const url=safeUrl(s?.url);if(!url||typeof s.name!=='string'||!s.name.trim()||typeof s.id!=='string'||ids.has(s.id)||!groups.has(s.category))throw Error('网址数据无效');ids.add(s.id);return{id:s.id,name:s.name.trim().slice(0,24),url,category:s.category,brand:typeof s.brand==='string'?s.brand.slice(0,30):''};});
  const tids=new Set();d.todos=raw.todos.map(t=>{if(!t||typeof t.id!=='string'||tids.has(t.id)||typeof t.text!=='string'||!t.text.trim())throw Error('待办数据无效');tids.add(t.id);return{id:t.id,text:t.text.trim().slice(0,100),done:!!t.done};});
  d.wallpaper=window.RabbitWallpapers.normalize(raw.wallpaper);
  d.note=typeof raw.note==='string'?raw.note.slice(0,5000):'';
  d.name=typeof raw.name==='string'&&raw.name.trim()?raw.name.trim().slice(0,20):'兔子';
  d.theme=raw.theme==='light'?'light':'dark';
  d.scene=['alpine','forest','midnight','custom'].includes(raw.scene)?raw.scene:'forest';
  d.customWallpaper=typeof raw.customWallpaper==='string'&&/^data:image\/(jpeg|png|webp);base64,[a-z\d+/=]+$/i.test(raw.customWallpaper)&&raw.customWallpaper.length<2600000?raw.customWallpaper:'';
  if(d.scene==='custom'&&!d.customWallpaper)d.scene='alpine';
  d.brightness=Number.isFinite(Number(raw.brightness))?Math.min(75,Math.max(20,Number(raw.brightness))):48;
  d.engine=['bing','google','baidu','local'].includes(raw.engine)?raw.engine:'bing';
  const t=raw.timer;if(t&&[5,15,25].includes(t.minutes)){const max=t.minutes*60;d.timer={minutes:t.minutes,remaining:Number.isFinite(t.remaining)?Math.max(0,Math.min(max,t.remaining)):max,endAt:Number.isFinite(t.endAt)?t.endAt:null,running:!!t.running&&Number.isFinite(t.endAt)};}
  if(raw.sessions&&typeof raw.sessions.day==='string'&&Number.isFinite(raw.sessions.count))d.sessions={day:raw.sessions.day,count:Math.max(0,Math.min(10000,raw.sessions.count))};
  return d;
}
let state;
try{const saved=localStorage.getItem(KEY);state=saved?normalize(JSON.parse(saved)):defaults();}catch{state=defaults();setTimeout(()=>toast('读取记录失败，已载入默认页面。原记录尚未覆盖。'),500);}
let currentCategory='all',editing=false,dragId=null,pendingImport=null,toastTimeout,saveNoteTimeout,storageUnavailable=false;
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').classList.remove('show'),3200);}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));storageUnavailable=false;return true;}catch{if(!storageUnavailable)toast('保存空间不足，请导出备份或换一张更小的壁纸');storageUnavailable=true;return false;}}
function el(tag,className,text){const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;}
const brands={
  rabbit:{bg:'#dce9c8',fg:'#385038',text:'兔'},
  github:{bg:'#f2f3ef',fg:'#252a26',svg:'<path fill="currentColor" stroke="none" d="M12 1.5a10.5 10.5 0 0 0-3.3 20.47c.52.1.72-.23.72-.51v-2c-2.94.64-3.56-1.25-3.56-1.25-.48-1.21-1.17-1.53-1.17-1.53-.96-.66.08-.65.08-.65 1.06.08 1.62 1.09 1.62 1.09.94 1.61 2.47 1.14 3.07.87.1-.68.37-1.14.67-1.41-2.35-.27-4.82-1.18-4.82-5.23 0-1.15.41-2.09 1.09-2.82-.11-.27-.47-1.34.1-2.8 0 0 .89-.29 2.89 1.08A10.1 10.1 0 0 1 12 6.46c.89 0 1.78.12 2.62.35 2-1.37 2.88-1.08 2.88-1.08.58 1.46.22 2.53.11 2.8.68.73 1.09 1.67 1.09 2.82 0 4.06-2.48 4.96-4.84 5.22.38.33.72.97.72 1.95v2.94c0 .28.19.61.73.51A10.5 10.5 0 0 0 12 1.5Z"/>'},
  chatgpt:{bg:'#e7eee4',fg:'#326449',svg:'<path d="M12 3c3-3 8 0 7 4 4 1 5 7 1 9 1 4-4 7-7 5-3 3-8 0-7-4-4-1-5-7-1-9-1-4 4-7 7-5Z"/><path d="m12 3 7 4-1 8-7 4-6-5V8l7-4 6 4v8l-6 4-6-4V8m0 0 7 4v8m-7-8 6-4 7 4m-13 4 7-4"/>'},
  notion:{bg:'#f8f7f0',fg:'#252b25',text:'N'},
  bilibili:{bg:'#ee9cb6',fg:'#fff',svg:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="m7 2 3 4m7-4-3 4M7 11v4m10-4v4m-7 1 2 1 2-1"/>'},
  youtube:{bg:'#fff5f0',fg:'#ed4941',svg:'<rect x="1" y="4" width="22" height="16" rx="5" fill="currentColor" stroke="none"/><path d="m10 8 6 4-6 4Z" stroke="none" fill="#fff"/>'},
  gmail:{bg:'#f7f5ed',fg:'#d75f4d',svg:'<path d="M3 19V6l9 7 9-7v13" stroke-width="3.5"/><path d="M3 6 12 13 21 6" stroke="#dc5a4c" stroke-width="3.5"/>'},
  figma:{bg:'#f5f2e9',fg:'#2e443c',svg:'<path fill="#f27662" stroke="none" d="M8 2h4v7H8a3.5 3.5 0 0 1 0-7"/><path fill="#f9ac96" stroke="none" d="M12 2h4a3.5 3.5 0 0 1 0 7h-4"/><path fill="#a581d4" stroke="none" d="M8 9h4v7H8a3.5 3.5 0 0 1 0-7"/><circle cx="15.5" cy="12.5" r="3.5" fill="#5ab5d8" stroke="none"/><path fill="#65b791" stroke="none" d="M8 16h4v3.5A3.5 3.5 0 1 1 8 16"/>'},
  red:{bg:'#e94f58',fg:'#fff',text:'红'},zhihu:{bg:'#3787cb',fg:'#fff',text:'知'},douban:{bg:'#499561',fg:'#fff',text:'豆'}
};
const customColors=[['#e1c99b','#624d29'],['#bbd1dd','#304f64'],['#d4c1dc','#64466f'],['#d4dfb7','#4c6030'],['#dfb9b1','#704b43']];
const localBrandIcons={github:'github',notion:'notion',bilibili:'bilibili',youtube:'youtube',gmail:'gmail',red:'xiaohongshu',zhihu:'zhihu',douban:'douban'};
function siteIcon(site){
 const node=el('span','site-icon');
 const file=localBrandIcons[site.brand];
 if(file){node.style.background='#fff';const img=el('img');img.src=`assets/icons/${file}.svg`;img.alt='';node.append(img);return node;}
 const b=brands[site.brand];
 if(b){node.style.background=b.bg;node.style.color=b.fg;if(b.svg)node.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${b.svg}</svg>`;else if(site.brand==='rabbit'){const img=el('img');img.src='assets/favicon.svg';img.alt='';node.append(img);}else node.textContent=b.text;}
 else{const hash=[...site.name].reduce((n,c)=>n+c.charCodeAt(0),0);const colors=customColors[hash%customColors.length];node.style.background=colors[0];node.style.color=colors[1];node.textContent=[...site.name][0].toUpperCase();}
 return node;
}
function selectCategory(id){currentCategory=id;$('search-input').value='';renderCategories();renderSites();}
function renderCategories(){if(currentCategory!=='all'&&!state.categories.some(c=>c.id===currentCategory))currentCategory='all';const categories=[{id:'all',name:'常用',icon:'grid'},...state.categories];$('rail-categories').replaceChildren();$('category-tabs').replaceChildren();for(const c of categories){const rail=el('button','rail-button'+(c.id===currentCategory?' active':''));rail.innerHTML=icon(c.icon);rail.append(el('span','',c.name));rail.setAttribute('aria-pressed',String(c.id===currentCategory));rail.onclick=()=>selectCategory(c.id);$('rail-categories').append(rail);const tab=el('button',c.id===currentCategory?'active':'',c.id==='all'?'全部':c.name);tab.setAttribute('aria-pressed',String(c.id===currentCategory));tab.onclick=()=>selectCategory(c.id);$('category-tabs').append(tab);}const add=el('button','category-add','＋');add.title='添加分类';add.setAttribute('aria-label','添加分类');add.onclick=()=>openDialog('group-dialog');$('category-tabs').append(add);const title=currentCategory==='all'?'常用网站':state.categories.find(c=>c.id===currentCategory)?.name;$('group-title').textContent=title;$('group-description').textContent=currentCategory==='all'?'':'';}
function renderSites(){const grid=$('links-grid');grid.replaceChildren();grid.classList.toggle('editing',editing);const query=state.engine==='local'?$('search-input').value.trim().toLowerCase():'';const sites=state.sites.filter(s=>(currentCategory==='all'||s.category===currentCategory)&&(!query||(s.name+' '+s.url).toLowerCase().includes(query)));for(const site of sites){const item=el('div','site-item');item.dataset.id=site.id;item.draggable=editing;const link=el('a','site-link');link.href=site.url;link.target='_blank';link.rel='noopener noreferrer';link.title=site.url+' · 右键编辑';link.addEventListener('contextmenu',e=>{e.preventDefault();openSite(site.id);});link.append(siteIcon(site),el('span','site-name',site.name));link.onclick=e=>{if(editing){e.preventDefault();openSite(site.id);}};const edit=el('button','site-edit');edit.innerHTML=icon('edit');edit.setAttribute('aria-label','编辑'+site.name);edit.onclick=()=>openSite(site.id);item.append(link,edit);item.addEventListener('dragstart',e=>{if(!editing)return;dragId=site.id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',site.id);item.classList.add('dragging');});item.addEventListener('dragend',()=>{dragId=null;document.querySelectorAll('.dragging,.drag-over').forEach(n=>n.classList.remove('dragging','drag-over'));});item.addEventListener('dragover',e=>{if(editing&&dragId&&dragId!==site.id){e.preventDefault();item.classList.add('drag-over');}});item.addEventListener('dragleave',()=>item.classList.remove('drag-over'));item.addEventListener('drop',e=>{e.preventDefault();if(!editing||!dragId||dragId===site.id)return;const from=state.sites.findIndex(s=>s.id===dragId);const target=state.sites.findIndex(s=>s.id===site.id);if(from<0||target<0)return;const [moved]=state.sites.splice(from,1);state.sites.splice(target,0,moved);persist();dragId=null;renderSites();});grid.append(item);}if(!sites.length&&query){grid.append(el('p','empty-links','没有匹配的网站'));}const add=el('button','add-item site-item');const tile=el('span','site-icon site-add');tile.innerHTML=icon('plus');add.append(tile,el('span','site-name','添加网站'));add.onclick=()=>openSite();grid.append(add);$('site-count').textContent=query?`找到 ${sites.length} 个网站`:`${sites.length} 个常用网站`;$('sorting-tip').textContent=editing?'拖动排序 · 点击编辑':'';$('edit-toggle').querySelector('span').textContent=editing?'完成':'编辑';$('edit-toggle').setAttribute('aria-pressed',String(editing));}
function openDialog(id){const dialog=$(id);if(!dialog.open)dialog.showModal();}
document.querySelectorAll('[data-dialog]').forEach(b=>b.onclick=()=>openDialog(b.dataset.dialog));
document.querySelectorAll('.close-dialog').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
function openSite(id){const site=state.sites.find(s=>s.id===id);$('site-id').value=site?.id||'';$('site-name').value=site?.name||'';$('site-url').value=site?.url||'';$('site-dialog-title').textContent=site?'编辑网站':'添加网站';$('site-error').textContent='';$('edit-position').hidden=!site;const options=state.categories.map(c=>{const o=el('option','',c.name);o.value=c.id;return o;});$('site-category').replaceChildren(...options);$('site-category').value=site?.category||(currentCategory==='all'?state.categories[0]?.id:currentCategory);if(!state.categories.length){toast('请先创建一个分类');openDialog('group-dialog');return;}openDialog('site-dialog');}
$('add-site-top').onclick=()=>openSite();$('edit-toggle').onclick=()=>{editing=!editing;renderSites();};
$('site-form').onsubmit=e=>{e.preventDefault();const name=$('site-name').value.trim();const url=safeUrl($('site-url').value);if(!name||!url){$('site-error').textContent='请输入名称和有效的网址，例如 https://example.com';return;}const id=$('site-id').value;const existing=state.sites.find(s=>s.id===id);const category=$('site-category').value;if(!state.categories.some(c=>c.id===category))return;const site={id:id||uid(),name,url,category,brand:existing&&new URL(existing.url).hostname===new URL(url).hostname?existing.brand:''};if(existing)Object.assign(existing,site);else{if(state.sites.length>=500){toast('最多可收藏 500 个网站');return;}state.sites.push(site);}const saved=persist();$('site-dialog').close();if(currentCategory!=='all'&&currentCategory!==category)currentCategory=category;renderCategories();renderSites();if(saved)toast(existing?'网址已更新':'已添加网站');};
$('delete-site').onclick=()=>{state.sites=state.sites.filter(s=>s.id!==$('site-id').value);persist();$('site-dialog').close();renderSites();toast('已移除网址');};
$('move-first').onclick=()=>{const i=state.sites.findIndex(s=>s.id===$('site-id').value);if(i<0)return;state.sites.unshift(...state.sites.splice(i,1));persist();$('site-dialog').close();renderSites();toast('已移到最前');};
$('add-group').onclick=()=>openDialog('group-dialog');$('group-form').onsubmit=e=>{e.preventDefault();const name=$('group-name').value.trim();if(!name)return;if(state.categories.some(c=>c.name===name)){toast('已经有这个分类了');return;}if(state.categories.length>=50){toast('最多可添加 50 个分类');return;}const id=uid();state.categories.push({id,name,icon:'grid'});persist();$('group-dialog').close();$('group-form').reset();selectCategory(id);toast('分类已创建');};
const engines={bing:'https://www.bing.com/search?q=',google:'https://www.google.com/search?q=',baidu:'https://www.baidu.com/s?wd='};
$('search-engine').value=state.engine;$('search-engine').onchange=()=>{state.engine=$('search-engine').value;persist();$('search-input').placeholder=state.engine==='local'?'搜索收藏':'搜索';renderSites();};
$('search-form').onsubmit=e=>{e.preventDefault();const query=$('search-input').value.trim();if(!query){$('search-input').focus();return;}if(state.engine==='local'){renderSites();return;}const destination=engines[state.engine]+encodeURIComponent(query);if(window.parent!==window){window.top.location.href=destination;}else{location.href=destination;}};
$('search-input').oninput=()=>{if(state.engine==='local')renderSites();};
function dayKey(){const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;}
let lastDate='';function updateClock(){const d=new Date();$('clock').textContent=d.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});const key=dayKey();const hour=d.getHours();const greet=hour<6?'夜深了':hour<11?'早上好':hour<14?'中午好':hour<18?'下午好':'晚上好';$('greeting').textContent=`${greet}，${state.name}`;if(key!==lastDate){lastDate=key;$('date-label').textContent=d.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});$('calendar-month').textContent=d.toLocaleDateString('en-US',{month:'long'}).toUpperCase()+' / '+d.getFullYear();$('calendar-day').textContent=String(d.getDate()).padStart(2,'0');$('calendar-week').textContent=d.toLocaleDateString('zh-CN',{weekday:'long'});$('week-strip').replaceChildren();const monday=new Date(d);monday.setDate(d.getDate()-((d.getDay()+6)%7));for(let i=0;i<7;i++){const wd=new Date(monday);wd.setDate(monday.getDate()+i);const span=el('span',wd.getDate()===d.getDate()?'today':'',String(wd.getDate()));span.title=wd.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});$('week-strip').append(span);}}}
function renderTodos(){const list=$('todo-list');list.replaceChildren();if(!state.todos.length){const empty=el('div','todo-empty','暂无待办');empty.append(el('span','',''));list.append(empty);}for(const todo of state.todos){const row=el('div','todo-row'+(todo.done?' done':''));const check=el('button','todo-check');check.innerHTML=icon('check');check.setAttribute('role','checkbox');check.setAttribute('aria-checked',String(todo.done));check.setAttribute('aria-label',todo.text);check.onclick=()=>{todo.done=!todo.done;persist();renderTodos();};const text=el('span','todo-text',todo.text);const remove=el('button','todo-delete');remove.innerHTML=icon('close');remove.setAttribute('aria-label','删除待办：'+todo.text);remove.onclick=()=>{state.todos=state.todos.filter(t=>t.id!==todo.id);persist();renderTodos();};row.append(check,text,remove);list.append(row);}const done=state.todos.filter(t=>t.done).length;$('todo-count').textContent=`${done} / ${state.todos.length}`;$('todo-summary').textContent=state.todos.length&&done===state.todos.length?'已全部完成':'';$('clear-done').disabled=done===0;const pending=state.todos.length-done;$('todo-badge').hidden=pending===0;$('todo-badge').textContent=String(pending);}
$('todo-form').onsubmit=e=>{e.preventDefault();const text=$('todo-input').value.trim();if(!text)return;if(state.todos.length>=500){toast('待办已达上限，请清理已完成事项');return;}state.todos.push({id:uid(),text,done:false});persist();$('todo-input').value='';renderTodos();$('todo-list').scrollTop=$('todo-list').scrollHeight;};
$('clear-done').onclick=()=>{state.todos=state.todos.filter(t=>!t.done);persist();renderTodos();};
$('note').value=state.note;$('note').oninput=()=>{state.note=$('note').value;$('note-length').textContent=state.note.length+' 字';$('note-state').textContent='正在保存';clearTimeout(saveNoteTimeout);saveNoteTimeout=setTimeout(()=>{$('note-state').textContent=persist()?'已保存':'保存失败，请导出';},250);};
window.addEventListener('pagehide',()=>{clearTimeout(saveNoteTimeout);persist();});
function renderPreferences(){document.documentElement.dataset.theme=state.theme;document.documentElement.style.setProperty('--dim',String((100-state.brightness)/150));window.RabbitWallpapers.render(state);$('display-name').value=state.name;$('brightness').value=state.brightness;document.querySelectorAll('[data-theme]').forEach(b=>{if(b.tagName==='BUTTON')b.classList.toggle('active',b.dataset.theme===state.theme);});document.querySelectorAll('[data-scene]').forEach(b=>b.classList.toggle('active',b.dataset.scene===state.scene));$('search-engine').value=state.engine;document.querySelector('.avatar').textContent=[...state.name][0];updateClock();}
$('display-name').oninput=()=>{state.name=$('display-name').value.trim()||'兔子';persist();updateClock();document.querySelector('.avatar').textContent=[...state.name][0];};
$('brightness').oninput=()=>{state.brightness=Number($('brightness').value);document.documentElement.style.setProperty('--dim',String((100-state.brightness)/150));persist();};
document.querySelectorAll('button[data-theme]').forEach(b=>b.onclick=()=>{state.theme=b.dataset.theme;persist();renderPreferences();});
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{state.scene=b.dataset.scene;state.wallpaper={kind:'builtin',provider:'custom'};persist();renderPreferences();});
$('wallpaper-upload').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024)throw Error('请选择 15MB 以内的 JPG、PNG 或 WebP 照片');const bitmap=await createImageBitmap(file);const scale=Math.min(1,1920/bitmap.width,1440/bitmap.height);const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const data=canvas.toDataURL('image/jpeg',.8);if(data.length>2500000)throw Error('这张照片过大，请选择较小的图片');const previous={scene:state.scene,customWallpaper:state.customWallpaper,wallpaper:state.wallpaper};state.customWallpaper=data;state.scene='custom';state.wallpaper={kind:'builtin',provider:'custom'};if(!persist()){Object.assign(state,previous);return;}renderPreferences();toast('壁纸已更换');}catch(error){toast(error.message||'无法读取这张照片');}e.target.value='';};
function setFocus(value){document.body.classList.toggle('focus-view',value);$('focus-view').setAttribute('aria-pressed',String(value));}
$('focus-view').onclick=()=>setFocus(!document.body.classList.contains('focus-view'));$('clock-button').onclick=()=>setFocus(true);$('exit-focus').onclick=()=>setFocus(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){setFocus(false);if(editing){editing=false;renderSites();}return;}const inField=['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);if((e.key==='/'&&!inField)||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){if(document.querySelector('dialog[open]'))return;e.preventDefault();$('search-input').focus();$('search-input').select();}});
function timerTick(){const t=state.timer;if(t.running&&t.endAt){t.remaining=Math.max(0,Math.ceil((t.endAt-Date.now())/1000));if(t.remaining===0){t.running=false;t.endAt=null;if(t.minutes===25){const day=dayKey();if(state.sessions.day!==day)state.sessions={day,count:0};state.sessions.count++;}persist();toast(t.minutes===25?'专注结束':'休息结束');}}renderTimer();}
function renderTimer(){const t=state.timer;const seconds=t.remaining;$('focus-toolbar-label').textContent=t.running?`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`:'计时';$('timer').textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;$('ring-progress').style.strokeDashoffset=String(508.938*(1-seconds/(t.minutes*60)));$('timer-caption').textContent=seconds===0?'计时结束':t.running?(t.minutes===25?'专注中':'休息中'):'准备开始';$('timer-start').querySelector('span').textContent=t.running?'暂停':seconds===0?'重新开始':seconds<t.minutes*60?'继续计时':t.minutes===25?'开始专注':'开始休息';$('timer-start').querySelector('svg').innerHTML=t.running?'<path d="M8 5v14M16 5v14"/>':'<use href="#i-play"/>';$('timer-start').setAttribute('aria-pressed',String(t.running));document.querySelectorAll('[data-minutes]').forEach(b=>b.classList.toggle('active',Number(b.dataset.minutes)===t.minutes));$('session-count').textContent=state.sessions.day===dayKey()&&state.sessions.count?`今天已完成 ${state.sessions.count} 段专注`:'';}
$('timer-start').onclick=()=>{const t=state.timer;if(t.running){t.remaining=Math.max(0,Math.ceil((t.endAt-Date.now())/1000));t.running=false;t.endAt=null;}else{if(t.remaining<=0)t.remaining=t.minutes*60;t.running=true;t.endAt=Date.now()+t.remaining*1000;}persist();renderTimer();};
$('timer-reset').onclick=()=>{state.timer={minutes:state.timer.minutes,remaining:state.timer.minutes*60,running:false,endAt:null};persist();renderTimer();};
document.querySelectorAll('[data-minutes]').forEach(b=>b.onclick=()=>{const minutes=Number(b.dataset.minutes);state.timer={minutes,remaining:minutes*60,running:false,endAt:null};persist();renderTimer();});
$('export-data').onclick=()=>{clearTimeout(saveNoteTimeout);state.note=$('note').value;const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download=`rabbit-newtab-backup-${new Date().toLocaleDateString('sv-SE')}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('备份已导出');};
$('import-data').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>5*1024*1024)throw Error('备份文件过大');pendingImport=normalize(JSON.parse(await file.text()));openDialog('confirm-dialog');}catch(error){pendingImport=null;toast(error instanceof SyntaxError?'这不是有效的 JSON 备份文件':error.message);}e.target.value='';};
$('confirm-import').onclick=()=>{if(!pendingImport)return;const previous=state;state=pendingImport;if(!persist()){state=previous;return;}pendingImport=null;currentCategory='all';editing=false;$('confirm-dialog').close();$('settings-dialog').close();renderAll();toast('备份已恢复');};
window.addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;try{state=normalize(JSON.parse(e.newValue));renderAll();}catch{/* Keep the current view when another tab writes invalid data. */}});
function renderAll(){renderPreferences();renderCategories();renderSites();renderTodos();if(document.activeElement!==$('note'))$('note').value=state.note;$('note-length').textContent=state.note.length+' 字';$('search-input').placeholder=state.engine==='local'?'搜索收藏':'搜索';timerTick();}
renderAll();setInterval(()=>{updateClock();timerTick();},1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateClock();timerTick();}});
const APP_VERSION='1.3.0';
let latestVersion=APP_VERSION,lastUpdateCheck=0,updateCheckRunning=false;
$('app-version').textContent=`v${APP_VERSION}`;
$('settings-version').textContent=`v${APP_VERSION}`;
async function checkForUpdate(manual=false){
  if(updateCheckRunning)return;
  if(!manual&&Date.now()-lastUpdateCheck<60000)return;
  updateCheckRunning=true;lastUpdateCheck=Date.now();
  const button=$('check-update');
  if(manual)button.textContent='正在检查…';
  try{
    const response=await fetch(new URL(`release.json?t=${Date.now()}`,location.href),{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('版本检查暂时不可用');
    const release=await response.json();
    if(typeof release.version!=='string'||!/^\d+\.\d+\.\d+$/.test(release.version))throw Error('版本信息无效');
    latestVersion=release.version;
    const available=latestVersion!==APP_VERSION;
    button.classList.toggle('update-ready',available);
    button.textContent=available?'新版可用 · 更新':'检查更新';
    if(manual&&!available)toast('已经是最新版本');
  }catch{button.textContent=latestVersion!==APP_VERSION?'新版可用 · 更新':'检查更新';if(manual)toast('暂时无法检查更新，请稍后再试');}
  finally{updateCheckRunning=false;}
}
$('check-update').onclick=()=>{
  if(latestVersion===APP_VERSION){checkForUpdate(true);return;}
  clearTimeout(saveNoteTimeout);state.note=$('note').value;
  if(!persist())return;
  const url=new URL(location.href);url.searchParams.set('_r',String(Date.now()));location.replace(url.href);
};
setInterval(()=>checkForUpdate(),60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkForUpdate();});
checkForUpdate();

// A readiness message lets the new-tab shell recover when the remote page cannot load.
if(window.parent!==window){window.parent.postMessage({type:'rabbit-newtab-ready',version:APP_VERSION},'*');}

window.RabbitWallpapers.init({getState:()=>state,toast,update:wallpaper=>{const previous=state.wallpaper;state.wallpaper=window.RabbitWallpapers.normalize(wallpaper);if(persist())return true;state.wallpaper=previous;return false;}});
