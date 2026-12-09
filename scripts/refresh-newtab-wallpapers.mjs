import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'public/newtab/wallpapers');
await mkdir(output,{recursive:true});
let previous={providers:{}};
try{previous=JSON.parse(await readFile(path.join(output,'catalog.json'),'utf8'));}catch{}
const headers={'User-Agent':'Rabbit-Newtab-Wallpapers/1.0','Accept':'application/json'};
async function json(url){const response=await fetch(url,{headers,signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error(`HTTP ${response.status}`);return response.json();}
const now=new Date().toISOString();
const githubRaw='https://raw.githubusercontent.com/linuxdeepin/deepin-wallpapers/master/';
const githubSource='https://github.com/linuxdeepin/deepin-wallpapers/blob/master/';
const encodePath=p=>p.split('/').map(encodeURIComponent).join('/');
async function bing(){
 const data=await json('https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=zh-CN');
 const items=(data.images||[]).filter(i=>i.urlbase?.startsWith('/th?id=')).map(i=>({id:`bing-${i.startdate}`,type:'image',provider:'bing',title:i.title||i.copyright,date:i.enddate||i.startdate,url:`https://www.bing.com${i.urlbase}_1920x1080.jpg`,thumb:`https://www.bing.com${i.urlbase}_640x360.jpg`,sourceUrl:i.copyrightlink,credit:i.copyright}));
 if(!items.length)throw Error('没有有效的必应壁纸');
 return{title:'必应壁纸',sourceUrl:'https://www.bing.com/',updatedAt:now,items};
}
async function wallhaven(){
 const data=await json('https://wallhaven.cc/api/v1/search?categories=100&purity=100&sorting=toplist&topRange=1M&atleast=1920x1080');
 const items=(data.data||[]).filter(i=>i.purity==='sfw'&&i.path?.startsWith('https://w.wallhaven.cc/')).slice(0,24).map(i=>({id:`wallhaven-${i.id}`,type:'image',provider:'wallhaven',title:`Wallhaven · ${i.resolution}`,url:i.path,thumb:i.thumbs.large,sourceUrl:i.url,credit:'Wallhaven · SFW',resolution:i.resolution}));
 if(!items.length)throw Error('没有有效的 Wallhaven 壁纸');
 return{title:'Wallhaven',sourceUrl:'https://wallhaven.cc/',updatedAt:now,items};
}
async function deepin(){
 const tree=await json('https://api.github.com/repos/linuxdeepin/deepin-wallpapers/git/trees/master?recursive=1');
 const files=tree.tree||[];
 const statics=files.filter(i=>i.type==='blob'&&/^deepin\/[^/]+\.(jpe?g|png|webp)$/i.test(i.path)).sort((a,b)=>a.size-b.size).slice(0,16);
 const items=statics.map(i=>({id:`deepin-${i.sha.slice(0,12)}`,type:'image',provider:'deepin',title:path.basename(i.path).replace(/\.[^.]+$/,'').replaceAll('-',' '),url:githubRaw+encodePath(i.path),thumb:githubRaw+encodePath(i.path),sourceUrl:githubSource+encodePath(i.path),credit:'Deepin · CC BY 4.0'}));
 const titles={Campfire_Camping_In_The_Forest:'林间营火',Cosmic_Galaxy_Nebula:'星云',Sailfish_In_The_Deep_Sea:'深海',Summer_Night_Breeze:'夏夜',default:'Deepin 动态背景'};
 const videos=files.filter(i=>i.type==='blob'&&/^deepin-livewallpapers\/[^/]+\.mp4$/i.test(i.path)).map(i=>{const name=path.basename(i.path,'.mp4');const poster=`deepin-livewallpapers/thumbnails/${name}.png`;return{id:`deepin-live-${i.sha.slice(0,12)}`,type:'video',provider:'dynamic',title:titles[name]||name,url:githubRaw+encodePath(i.path),thumb:files.some(f=>f.path===poster)?githubRaw+encodePath(poster):'assets/forest.webp',sourceUrl:githubSource+encodePath(i.path),credit:'Deepin · CC BY 4.0',size:i.size};});
 if(!items.length||!videos.length)throw Error('Deepin 目录不完整');
 return{deepin:{title:'Deepin',sourceUrl:'https://github.com/linuxdeepin/deepin-wallpapers',updatedAt:now,items},dynamic:{title:'动态壁纸',sourceUrl:'https://github.com/linuxdeepin/deepin-wallpapers/tree/master/deepin-livewallpapers',updatedAt:now,items:videos}};
}
const providers={};
await Promise.all([['bing',bing],['wallhaven',wallhaven],['deepin',deepin]].map(async([name,collect])=>{
 try{const result=await collect();if(name==='deepin')Object.assign(providers,result);else providers[name]=result;}
 catch(error){for(const key of name==='deepin'?['deepin','dynamic']:[name])providers[key]={...(previous.providers?.[key]||{title:key,items:[],updatedAt:null}),error:'来源暂时不可用，显示上次更新的目录'};console.warn(`${name}: ${error.message}`);}
}));
// The browser only requests this same-origin index. Bing and Wallhaven do not
// permit cross-origin browser API calls; their media is still loaded directly.
let sharp;
try{sharp=(await import('sharp')).default;}catch{}
if(sharp&&providers.deepin?.items.length){
 const items=providers.deepin.items;
 let cursor=0;
 await Promise.all(Array.from({length:3},async()=>{while(cursor<items.length){const item=items[cursor++];try{
  const response=await fetch(item.url,{signal:AbortSignal.timeout(10000)});if(!response.ok)continue;
  const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length>16*1024*1024)continue;
  const filename=`${item.id}.webp`;await writeFile(path.join(output,filename),await sharp(bytes).resize(560,315,{fit:'cover'}).webp({quality:72}).toBuffer());item.thumb=`wallpapers/${filename}`;
 }catch{}}}));
}
const catalog={schemaVersion:1,updatedAt:now,providers};
await writeFile(path.join(output,'catalog.json'),JSON.stringify(catalog,null,2)+'\n');
console.log(JSON.stringify(Object.fromEntries(Object.entries(providers).map(([key,p])=>[key,{items:p.items.length,cached:!!p.error}]))));
