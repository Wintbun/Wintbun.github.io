'use strict';
window.RabbitWallpapers=(()=>{
 const $=id=>document.getElementById(id);
 const labels={bing:'必应壁纸',dynamic:'动态壁纸',wallhaven:'Wallhaven',deepin:'Deepin',custom:'自定义壁纸'};
 const descriptions={bing:'必应每日图片',dynamic:'Deepin 官方动态视频 · 静音循环播放',wallhaven:'Wallhaven 热门壁纸 · 仅 SFW',deepin:'Deepin 官方壁纸 · CC BY 4.0',custom:'内置背景、本地文件或网络链接'};
 let controller=null,catalog=null,catalogPromise=null,catalogFetchedAt=0,provider='bing',selection=0,requested='',activeUrl='',objectUrl='',renderedState=null,painted=false,fadeTimer=0;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function https(value){try{const u=new URL(String(value||''));return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}}
 function normalize(raw){
  const kind=['image','video','local-video'].includes(raw?.kind)?raw.kind:'builtin';
  if(kind==='builtin')return{kind:'builtin',provider:'custom'};
  const p=Object.hasOwn(labels,raw?.provider)?raw.provider:'custom';
  const localId=typeof raw?.localId==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(raw.localId)?raw.localId:'';
  const url=https(raw?.url);
  if(kind==='local-video'?!localId:!url)return{kind:'builtin',provider:'custom'};
  return{kind,provider:p,id:String(raw.id||'').slice(0,100),url,poster:https(raw.poster),title:String(raw.title||'壁纸').slice(0,120),sourceUrl:https(raw.sourceUrl),credit:String(raw.credit||labels[p]).slice(0,300),daily:kind==='image'&&p==='bing'&&raw.daily===true,paused:raw.paused===true,localId};
 }
 function node(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
 function status(text){$('wallpaper-status').textContent=text;}
 function notify(text){controller?.toast(text);}
 function stopVideo(){const video=$('wallpaper-video');video.pause();video.removeAttribute('src');video.hidden=true;video.load();if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl='';}}
 function footer(wp,state){
  const builtin={alpine:'山湖',forest:'森林',coast:'海岸',dunes:'沙丘',mountain:'远山',midnight:'纯色',custom:'自选壁纸'};
  $('scene-caption').textContent=wp.kind==='builtin'?builtin[state.scene]||'壁纸':wp.title;
  const credit=document.querySelector('.credit-detail');
  credit.textContent=wp.kind==='builtin'?'Unsplash':wp.kind==='local-video'?'本地视频':wp.provider==='custom'?'自定义':labels[wp.provider];
  credit.hidden=wp.kind==='builtin'&&['custom','midnight'].includes(state.scene);
  $('wallpaper-next').hidden=wp.kind==='builtin'||wp.provider==='custom';
  const video=wp.kind==='video'||wp.kind==='local-video';
  $('wallpaper-motion').hidden=!video;
  $('wallpaper-motion').textContent=$('wallpaper-video').paused?'播放壁纸':'暂停壁纸';
  $('wallpaper-source').hidden=!wp.sourceUrl;
  if(wp.sourceUrl)$('wallpaper-source').href=wp.sourceUrl;
 }
 function paintImage(value){
  const current=$('wallpaper'),previous=$('wallpaper-previous');clearTimeout(fadeTimer);
  if(painted&&!reducedMotion.matches&&current.style.backgroundImage!==value&&$('wallpaper-video').hidden){
   previous.style.transition='none';previous.style.backgroundImage=getComputedStyle(current).backgroundImage;previous.style.opacity='1';current.style.backgroundImage=value;
   void previous.offsetWidth;previous.style.transition='';previous.style.opacity='0';fadeTimer=setTimeout(()=>{previous.style.backgroundImage='none';},460);
  }else{previous.style.opacity='0';previous.style.backgroundImage='none';current.style.backgroundImage=value;}
  painted=true;
 }
 function builtin(state){
  const path=['coast','dunes','mountain'].includes(state.scene)?'../wallpapers/'+state.scene+'.webp':'assets/'+(state.scene==='alpine'?'alpine':'forest')+'.webp';
  stopVideo();paintImage(state.scene==='custom'&&state.customWallpaper?`url(${JSON.stringify(state.customWallpaper)})`:state.scene==='midnight'?'none':`url("${path}")`);activeUrl='';footer({kind:'builtin'},state);
 }
 function identity(wp,state){return wp.kind==='builtin'?`builtin:${state.scene}:${state.scene==='custom'?state.customWallpaper||'':''}`:JSON.stringify(wp);}
 function imageReady(url){return new Promise((resolve,reject)=>{const image=new Image();const timeout=setTimeout(()=>{image.src='';reject(Error('壁纸加载超时'));},20000);image.onload=()=>{clearTimeout(timeout);image.decode().catch(()=>{}).then(()=>resolve(image));};image.onerror=()=>{clearTimeout(timeout);reject(Error('图片无法加载，请尝试其他壁纸'));};image.referrerPolicy='no-referrer';image.src=url;});}
 function videoReady(url,poster){return new Promise((resolve,reject)=>{const video=node('video','wallpaper-video');video.muted=true;video.loop=true;video.playsInline=true;video.preload='auto';video.hidden=true;if(poster)video.poster=poster;const timeout=setTimeout(()=>{video.removeAttribute('src');video.load();reject(Error('视频加载超时，请尝试其他视频'));},25000);video.onloadeddata=()=>{clearTimeout(timeout);video.onloadeddata=null;video.onerror=null;resolve(video);};video.onerror=()=>{clearTimeout(timeout);reject(Error('视频无法播放，请使用 MP4 或 WebM 文件'));};video.src=url;video.load();});}
 async function db(){return new Promise((resolve,reject)=>{const req=indexedDB.open('rabbit-wallpapers',1);req.onupgradeneeded=()=>req.result.createObjectStore('videos');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('浏览器无法保存本地视频'));});}
 async function videoStore(action,id,value){const database=await db();try{return await new Promise((resolve,reject)=>{const tx=database.transaction('videos',action==='get'?'readonly':'readwrite');const store=tx.objectStore('videos');const req=action==='get'?store.get(id):action==='put'?store.put(value,id):store.delete(id);let result;req.onsuccess=()=>{result=req.result;};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(Error('本地视频保存失败，可能没有足够空间'));tx.onabort=()=>reject(Error('本地视频保存已取消'));});}finally{database.close();}}
 async function apply(raw,{commit=true,quiet=false}={}){
  const wp=normalize(raw);if(wp.kind==='builtin')return;
  const token=++selection;let temporaryUrl='',candidateVideo=null;
  if(!quiet)status(`正在加载：${wp.title}`);
  try{
   let url=wp.url;
   if(wp.kind==='local-video'){const blob=await videoStore('get',wp.localId);if(!(blob instanceof Blob))throw Error('本地视频不存在，请在自定义壁纸中重新上传');temporaryUrl=URL.createObjectURL(blob);url=temporaryUrl;}
   if(token!==selection)return;
   if(wp.kind==='image')await imageReady(url);else candidateVideo=await videoReady(url,wp.poster);
   if(token!==selection){if(candidateVideo){candidateVideo.removeAttribute('src');candidateVideo.load();}return;}
   const before=controller?.getState()?.wallpaper;
   if(commit&&!controller?.update(wp)){if(candidateVideo){candidateVideo.removeAttribute('src');candidateVideo.load();}return;}
   stopVideo();
   if(candidateVideo){$('wallpaper-previous').style.opacity='0';candidateVideo.id='wallpaper-video';$('wallpaper-video').replaceWith(candidateVideo);candidateVideo.hidden=false;objectUrl=temporaryUrl;temporaryUrl='';if(!wp.paused&&!reducedMotion.matches&&!document.hidden){candidateVideo.play().then(()=>{if(token===selection)footer(wp,controller?.getState()||renderedState);}).catch(()=>{});}}
   else paintImage(`url(${JSON.stringify(url)})`);
   activeUrl=url;requested=identity(wp,controller?.getState()||renderedState);footer(wp,controller?.getState()||renderedState);
   if(commit&&before?.kind==='local-video'&&before.localId!==wp.localId)videoStore('delete',before.localId).catch(()=>{});
   renderSelection();if(wp.provider==='bing')$('bing-daily').checked=!!wp.daily;if(!quiet)status('已应用，关闭窗口即可查看');
  }catch(error){if(token!==selection)return;if(!activeUrl&&renderedState)builtin(renderedState);if(!quiet)status(error.message);notify(error.message);}
  finally{if(temporaryUrl)URL.revokeObjectURL(temporaryUrl);}
 }
 function render(state){
  renderedState=state;const wp=normalize(state.wallpaper);const next=identity(wp,state);
  if(next===requested){footer(wp,state);return;}
  requested=next;
  if(wp.kind==='builtin'){selection++;builtin(state);}else apply(wp,{commit:false,quiet:true});
 }
 async function loadCatalog(force=false){
  if(catalog&&!force&&Date.now()-catalogFetchedAt<3600000)return catalog;
  if(catalogPromise)return catalogPromise;
  catalogPromise=(async()=>{const response=await fetch(`wallpapers/catalog.json?t=${force?Date.now():Math.floor(Date.now()/3600000)}`,{cache:'no-cache',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('壁纸目录暂时不可用');const data=await response.json();if(data.schemaVersion!==1||!data.providers)throw Error('壁纸目录格式无效');catalog=data;catalogFetchedAt=Date.now();return data;})();
  try{return await catalogPromise;}finally{catalogPromise=null;}
 }
 function candidate(item,{daily=false}={}){return normalize({kind:item.type==='video'?'video':'image',provider:item.provider,id:item.id,url:item.url,poster:https(item.thumb),title:item.title,sourceUrl:item.sourceUrl,credit:item.credit,daily});}
 function renderSelection(){const wp=controller?.getState()?.wallpaper;document.querySelectorAll('.wallpaper-option').forEach(item=>{const selected=item.dataset.wallpaperId===wp?.id;item.classList.toggle('selected',selected);item.querySelector('button').setAttribute('aria-pressed',String(selected));});}
 function cards(items){
  const gallery=$('wallpaper-gallery');gallery.replaceChildren();
  for(const item of items){
   if(!https(item.url)||!['image','video'].includes(item.type))continue;
   const card=node('article','wallpaper-option');card.dataset.wallpaperId=String(item.id);
   const button=node('button','wallpaper-preview');button.type='button';button.setAttribute('aria-label',`应用 ${item.title}`);
   const img=node('img');img.src=https(item.thumb)||new URL(item.thumb||'assets/forest.webp',location.href).href;img.alt=String(item.title||'壁纸');img.loading=gallery.children.length<6?'eager':'lazy';img.decoding='async';img.width=560;img.height=350;img.classList.add('thumb-loading');img.onload=()=>img.classList.remove('thumb-loading');img.referrerPolicy='no-referrer';img.onerror=()=>{img.classList.remove('thumb-loading');img.classList.add('thumbnail-failed');img.removeAttribute('src');img.alt='预览暂不可用';};button.append(img);
   if(item.type==='video'){const chip=node('span','video-chip','动态');button.append(chip);}
   button.onclick=async()=>{const first=catalog?.providers?.bing?.items?.[0];const daily=provider==='bing'&&$('bing-daily').checked&&first?.id===item.id;card.classList.add('loading');try{await apply(candidate(item,{daily}));}finally{card.classList.remove('loading');}};
   const title=node('h4','',item.title);title.title=item.title;
   const source=node('a','',item.credit||labels[provider]);source.href=https(item.sourceUrl)||'https://github.com/linuxdeepin/deepin-wallpapers';source.target='_blank';source.rel='noopener noreferrer';source.title='查看来源与作者信息';
   card.append(button,title,source);gallery.append(card);
  }
  renderSelection();
 }
 async function showProvider(next,force=false){
  const previousProvider=provider;provider=Object.hasOwn(labels,next)?next:'bing';const selected=provider;if(previousProvider!==provider){$('wallpaper-gallery').replaceChildren();$('wallpaper-gallery').scrollTop=0;}
  document.querySelectorAll('[data-provider]').forEach(button=>{button.setAttribute('aria-selected',String(button.dataset.provider===provider));button.tabIndex=button.dataset.provider===provider?0:-1;});
  $('wallpaper-provider-title').textContent=labels[provider];$('wallpaper-provider-description').textContent=descriptions[provider];
  const custom=provider==='custom';$('wallpaper-custom').hidden=!custom;$('wallpaper-gallery').hidden=custom;$('wallpaper-provider-options').hidden=custom;$('bing-daily-wrap').hidden=provider!=='bing';$('wallpaper-gallery').setAttribute('aria-labelledby',`wp-tab-${provider}`);$('wallpaper-catalog-date').textContent='';
  $('wallpaper-provider-link').hidden=custom;
  if(custom){status('');return;}
  status('正在加载壁纸目录…');$('wallpaper-gallery').setAttribute('aria-busy','true');
  try{
   await loadCatalog(force);if(provider!==selected)return;
   const group=catalog.providers[provider];const items=Array.isArray(group?.items)?group.items:[];cards(items);
   status(group?.error||(!items.length?'这个来源暂时没有可用壁纸':`${items.length} 张${provider==='dynamic'?' · 视频静音循环播放':''}`));
   if(group?.updatedAt)$('wallpaper-catalog-date').textContent='目录更新 '+new Date(group.updatedAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
   $('wallpaper-provider-link').href=https(group?.sourceUrl)||'https://github.com/linuxdeepin/deepin-wallpapers';
   const wp=controller.getState().wallpaper;$('bing-daily').checked=wp?.provider==='bing'?!!wp.daily:true;
  }catch(error){if(provider===selected){$('wallpaper-gallery').replaceChildren();status(`${error.message}，可刷新重试或使用自定义壁纸`);}}
  finally{if(provider===selected)$('wallpaper-gallery').removeAttribute('aria-busy');}
 }
 async function refreshDaily(){
  const wp=controller.getState().wallpaper;if(!wp?.daily||wp.provider!=='bing')return;
  try{const data=await loadCatalog();const first=data.providers.bing?.items?.[0];if(first&&controller.getState().wallpaper===wp&&wp.daily&&first.id!==wp.id)await apply(candidate(first,{daily:true}),{quiet:true});}catch{}
 }
 function init(api){
  controller=api;
  document.querySelectorAll('[data-dialog="wallpaper-dialog"]').forEach(button=>button.addEventListener('click',()=>showProvider(controller.getState().wallpaper?.kind==='builtin'?'bing':controller.getState().wallpaper?.provider||'bing')));
  document.querySelectorAll('[data-provider]').forEach(button=>{button.onclick=()=>showProvider(button.dataset.provider);button.onkeydown=event=>{const tabs=[...document.querySelectorAll('[data-provider]')];let index=tabs.indexOf(button);if(event.key==='ArrowDown'||event.key==='ArrowRight')index=(index+1)%tabs.length;else if(event.key==='ArrowUp'||event.key==='ArrowLeft')index=(index+tabs.length-1)%tabs.length;else return;event.preventDefault();tabs[index].focus();showProvider(tabs[index].dataset.provider);};});
  $('wallpaper-refresh').onclick=()=>showProvider(provider,true);
  $('bing-daily').onchange=()=>{const wp=normalize(controller.getState().wallpaper);if(wp.provider==='bing'){wp.daily=$('bing-daily').checked;controller.update(wp);if(wp.daily)refreshDaily();}};
  $('wallpaper-next').onclick=async()=>{const wp=controller.getState().wallpaper;try{await loadCatalog();if(controller.getState().wallpaper!==wp)return;const items=catalog.providers[wp.provider]?.items||[];if(!items.length)throw Error('此来源暂时没有可用壁纸');const index=items.findIndex(i=>i.id===wp.id);apply(candidate(items[(index+1)%items.length]));}catch(error){notify(error.message);}};
  $('wallpaper-motion').onclick=async()=>{const video=$('wallpaper-video');const wp=normalize(controller.getState().wallpaper);if(video.paused){try{await video.play();wp.paused=false;}catch{notify('请再次点击播放，或尝试其他视频');}}else{video.pause();wp.paused=true;}controller.update(wp);requested=identity(wp,controller.getState());footer(wp,controller.getState());};
  $('wallpaper-url-form').onsubmit=event=>{event.preventDefault();const url=https($('wallpaper-url').value.trim());if(!url){status('请输入有效的 HTTPS 图片或视频直链');return;}apply({kind:$('wallpaper-url-type').value,provider:'custom',url,title:'自定义壁纸',credit:'自定义'});};
  $('wallpaper-video-upload').onchange=async event=>{const file=event.target.files?.[0];if(!file)return;let id='';try{
   if(!['video/mp4','video/webm'].includes(file.type)||file.size>80*1024*1024)throw Error('请选择 80MB 以内的 MP4 或 WebM 视频');
   id=crypto.randomUUID();status('正在保存本地视频…');await videoStore('put',id,file);await apply({kind:'local-video',provider:'custom',localId:id,title:file.name,credit:'本地视频'});
   if(controller.getState().wallpaper?.localId!==id)await videoStore('delete',id);
  }catch(error){status(error.message);notify(error.message);if(id)videoStore('delete',id).catch(()=>{});}event.target.value='';};
  document.addEventListener('visibilitychange',()=>{const video=$('wallpaper-video');if(document.hidden)video.pause();else{const wp=controller.getState().wallpaper;if(!video.hidden&&!wp?.paused&&!reducedMotion.matches)video.play().catch(()=>{});refreshDaily();}});
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)$('wallpaper-video').pause();});
  refreshDaily();setInterval(refreshDaily,3600000);
 }
 return{normalize,render,init};
})();
