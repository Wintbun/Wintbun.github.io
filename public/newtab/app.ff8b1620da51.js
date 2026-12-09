'use strict';
const $ = (id) => document.getElementById(id);
const KEY = 'rabbit-newtab-v1';
const uid = () => crypto.randomUUID();
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const defaults = () => ({version:1,name:'兔子',layout:'grid',iconSize:58,blur:0,showSeconds:false,showDomains:true,openMode:'new',recent:[],wallpaper:{kind:'builtin',provider:'custom'},theme:'dark',scene:'forest',customWallpaper:'',brightness:60,engine:'bing',note:'',categories:[{id:'work',name:'工作',icon:'case'},{id:'inspire',name:'灵感',icon:'spark'},{id:'life',name:'生活',icon:'play'}],sites:[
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
  d.layout=raw.layout==='list'?'list':'grid';
  d.iconSize=Number.isFinite(raw.iconSize)?Math.min(72,Math.max(44,raw.iconSize)):58;
  d.blur=Number.isFinite(raw.blur)?Math.min(20,Math.max(0,raw.blur)):0;
  d.showSeconds=raw.showSeconds===true;
  d.showDomains=raw.showDomains!==false;
  d.openMode=raw.openMode==='same'?'same':'new';
  d.recent=Array.isArray(raw.recent)?[...new Set(raw.recent.filter(id=>ids.has(id)))].slice(0,12):[];
  d.note=typeof raw.note==='string'?raw.note.slice(0,5000):'';
  d.name=typeof raw.name==='string'&&raw.name.trim()?raw.name.trim().slice(0,20):'兔子';
  d.theme=raw.theme==='light'?'light':'dark';
  d.scene=['alpine','forest','coast','dunes','mountain','midnight','custom'].includes(raw.scene)?raw.scene:'forest';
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
const localBrandIcons={chatgpt:'openai',github:'github',notion:'notion',bilibili:'bilibili',youtube:'youtube',gmail:'gmail',red:'xiaohongshu',zhihu:'zhihu',douban:'douban'};
const brandSvg={"github":"<svg class=\"brand-logo\" aria-hidden=\"true\" focusable=\"false\" style=\"fill:#24292F;stroke:none\" fill=\"#24292F\" role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><title>GitHub</title><path d=\"M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12\"/></svg>","zhihu":"<svg class=\"brand-logo\" aria-hidden=\"true\" focusable=\"false\" style=\"fill:#0084FF;stroke:none\" fill=\"#0084FF\" role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><title>Zhihu</title><path d=\"M5.721 0C2.251 0 0 2.25 0 5.719V18.28C0 21.751 2.252 24 5.721 24h12.56C21.751 24 24 21.75 24 18.281V5.72C24 2.249 21.75 0 18.281 0zm1.964 4.078c-.271.73-.5 1.434-.68 2.11h4.587c.545-.006.445 1.168.445 1.171H9.384a58.104 58.104 0 01-.112 3.797h2.712c.388.023.393 1.251.393 1.266H9.183a9.223 9.223 0 01-.408 2.102l.757-.604c.452.456 1.512 1.712 1.906 2.177.473.681.063 2.081.063 2.081l-2.794-3.382c-.653 2.518-1.845 3.607-1.845 3.607-.523.468-1.58.82-2.64.516 2.218-1.73 3.44-3.917 3.667-6.497H4.491c0-.015.197-1.243.806-1.266h2.71c.024-.32.086-3.254.086-3.797H6.598c-.136.406-.158.447-.268.753-.594 1.095-1.603 1.122-1.907 1.155.906-1.821 1.416-3.6 1.591-4.064.425-1.124 1.671-1.125 1.671-1.125zM13.078 6h6.377v11.33h-2.573l-2.184 1.373-.401-1.373h-1.219zm1.313 1.219v8.86h.623l.263.937 1.455-.938h1.456v-8.86z\"/></svg>","douban":"<svg class=\"brand-logo\" aria-hidden=\"true\" focusable=\"false\" style=\"fill:#2E963D;stroke:none\" fill=\"#2E963D\" role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><title>Douban</title><path d=\"M.51 3.06h22.98V.755H.51V3.06Zm20.976 2.537v9.608h-2.137l-1.669 5.76H24v2.28H0v-2.28h6.32l-1.67-5.76H2.515V5.597h18.972Zm-5.066 9.608H7.58l1.67 5.76h5.501l1.67-5.76ZM18.367 7.9H5.634v5.025h12.733V7.9Z\"/></svg>","bilibili":"<svg class=\"brand-logo\" aria-hidden=\"true\" focusable=\"false\" style=\"fill:#00A1D6;stroke:none\" fill=\"#00A1D6\" role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><title>Bilibili</title><path d=\"M17.813 4.653h.854c1.51.054 2.769.578 3.773 1.574 1.004.995 1.524 2.249 1.56 3.76v7.36c-.036 1.51-.556 2.769-1.56 3.773s-2.262 1.524-3.773 1.56H5.333c-1.51-.036-2.769-.556-3.773-1.56S.036 18.858 0 17.347v-7.36c.036-1.511.556-2.765 1.56-3.76 1.004-.996 2.262-1.52 3.773-1.574h.774l-1.174-1.12a1.234 1.234 0 0 1-.373-.906c0-.356.124-.658.373-.907l.027-.027c.267-.249.573-.373.92-.373.347 0 .653.124.92.373L9.653 4.44c.071.071.134.142.187.213h4.267a.836.836 0 0 1 .16-.213l2.853-2.747c.267-.249.573-.373.92-.373.347 0 .662.151.929.4.267.249.391.551.391.907 0 .355-.124.657-.373.906zM5.333 7.24c-.746.018-1.373.276-1.88.773-.506.498-.769 1.13-.786 1.894v7.52c.017.764.28 1.395.786 1.893.507.498 1.134.756 1.88.773h13.334c.746-.017 1.373-.275 1.88-.773.506-.498.769-1.129.786-1.893v-7.52c-.017-.765-.28-1.396-.786-1.894-.507-.497-1.134-.755-1.88-.773zM8 11.107c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c0-.373.129-.689.386-.947.258-.257.574-.386.947-.386zm8 0c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c.017-.391.15-.711.4-.96.249-.249.56-.373.933-.373Z\"/></svg>","notion":"<svg class=\"brand-logo\" aria-hidden=\"true\" focusable=\"false\" style=\"fill:#000000;stroke:none\" fill=\"#000000\" role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><title>Notion</title><path d=\"M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z\"/></svg>","youtube":"<svg class=\"brand-logo\" aria-hidden=\"true\" focusable=\"false\" style=\"fill:#FF0033;stroke:none\" fill=\"#FF0033\" role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><title>YouTube</title><path d=\"M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z\"/></svg>","gmail":"<svg class=\"brand-logo\" aria-hidden=\"true\" focusable=\"false\" style=\"fill:#EA4335;stroke:none\" fill=\"#EA4335\" role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><title>Gmail</title><path d=\"M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z\"/></svg>","openai":"<svg class=\"brand-logo\" aria-hidden=\"true\" focusable=\"false\" style=\"fill:#202529;stroke:none\" role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><title>OpenAI</title><path d=\"M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z\"/></svg>","xiaohongshu":"<svg class=\"brand-logo\" aria-hidden=\"true\" focusable=\"false\" style=\"fill:#FF2442;stroke:none\" fill=\"#FF2442\" role=\"img\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><title>Xiaohongshu</title><path d=\"M22.405 9.879c.002.016.01.02.07.019h.725a.797.797 0 0 0 .78-.972.794.794 0 0 0-.884-.618.795.795 0 0 0-.692.794c0 .101-.002.666.001.777zm-11.509 4.808c-.203.001-1.353.004-1.685.003a2.528 2.528 0 0 1-.766-.126.025.025 0 0 0-.03.014L7.7 16.127a.025.025 0 0 0 .01.032c.111.06.336.124.495.124.66.01 1.32.002 1.981 0 .01 0 .02-.006.023-.015l.712-1.545a.025.025 0 0 0-.024-.036zM.477 9.91c-.071 0-.076.002-.076.01a.834.834 0 0 0-.01.08c-.027.397-.038.495-.234 3.06-.012.24-.034.389-.135.607-.026.057-.033.042.003.112.046.092.681 1.523.787 1.74.008.015.011.02.017.02.008 0 .033-.026.047-.044.147-.187.268-.391.371-.606.306-.635.44-1.325.486-1.706.014-.11.021-.22.03-.33l.204-2.616.022-.293c.003-.029 0-.033-.03-.034zm7.203 3.757a1.427 1.427 0 0 1-.135-.607c-.004-.084-.031-.39-.235-3.06a.443.443 0 0 0-.01-.082c-.004-.011-.052-.008-.076-.008h-1.48c-.03.001-.034.005-.03.034l.021.293c.076.982.153 1.964.233 2.946.05.4.186 1.085.487 1.706.103.215.223.419.37.606.015.018.037.051.048.049.02-.003.742-1.642.804-1.765.036-.07.03-.055.003-.112zm3.861-.913h-.872a.126.126 0 0 1-.116-.178l1.178-2.625a.025.025 0 0 0-.023-.035l-1.318-.003a.148.148 0 0 1-.135-.21l.876-1.954a.025.025 0 0 0-.023-.035h-1.56c-.01 0-.02.006-.024.015l-.926 2.068c-.085.169-.314.634-.399.938a.534.534 0 0 0-.02.191.46.46 0 0 0 .23.378.981.981 0 0 0 .46.119h.59c.041 0-.688 1.482-.834 1.972a.53.53 0 0 0-.023.172.465.465 0 0 0 .23.398c.15.092.342.12.475.12l1.66-.001c.01 0 .02-.006.023-.015l.575-1.28a.025.025 0 0 0-.024-.035zm-6.93-4.937H3.1a.032.032 0 0 0-.034.033c0 1.048-.01 2.795-.01 6.829 0 .288-.269.262-.28.262h-.74c-.04.001-.044.004-.04.047.001.037.465 1.064.555 1.263.01.02.03.033.051.033.157.003.767.009.938-.014.153-.02.3-.06.438-.132.3-.156.49-.419.595-.765.052-.172.075-.353.075-.533.002-2.33 0-4.66-.007-6.991a.032.032 0 0 0-.032-.032zm11.784 6.896c0-.014-.01-.021-.024-.022h-1.465c-.048-.001-.049-.002-.05-.049v-4.66c0-.072-.005-.07.07-.07h.863c.08 0 .075.004.075-.074V8.393c0-.082.006-.076-.08-.076h-3.5c-.064 0-.075-.006-.075.073v1.445c0 .083-.006.077.08.077h.854c.075 0 .07-.004.07.07v4.624c0 .095.008.084-.085.084-.37 0-1.11-.002-1.304 0-.048.001-.06.03-.06.03l-.697 1.519s-.014.025-.008.036c.006.01.013.008.058.008 1.748.003 3.495.002 5.243.002.03-.001.034-.006.035-.033v-1.539zm4.177-3.43c0 .013-.007.023-.02.024-.346.006-.692.004-1.037.004-.014-.002-.022-.01-.022-.024-.005-.434-.007-.869-.01-1.303 0-.072-.006-.071.07-.07l.733-.003c.041 0 .081.002.12.015.093.025.16.107.165.204.006.431.002 1.153.001 1.153zm2.67.244a1.953 1.953 0 0 0-.883-.222h-.18c-.04-.001-.04-.003-.042-.04V10.21c0-.132-.007-.263-.025-.394a1.823 1.823 0 0 0-.153-.53 1.533 1.533 0 0 0-.677-.71 2.167 2.167 0 0 0-1-.258c-.153-.003-.567 0-.72 0-.07 0-.068.004-.068-.065V7.76c0-.031-.01-.041-.046-.039H17.93s-.016 0-.023.007c-.006.006-.008.012-.008.023v.546c-.008.036-.057.015-.082.022h-.95c-.022.002-.028.008-.03.032v1.481c0 .09-.004.082.082.082h.913c.082 0 .072.128.072.128V11.19s.003.117-.06.117h-1.482c-.068 0-.06.082-.06.082v1.445s-.01.068.064.068h1.457c.082 0 .076-.006.076.079v3.225c0 .088-.007.081.082.081h1.43c.09 0 .082.007.082-.08v-3.27c0-.029.006-.035.033-.035l2.323-.003c.098 0 .191.02.28.061a.46.46 0 0 1 .274.407c.008.395.003.79.003 1.185 0 .259-.107.367-.33.367h-1.218c-.023.002-.029.008-.028.033.184.437.374.871.57 1.303a.045.045 0 0 0 .04.026c.17.005.34.002.51.003.15-.002.517.004.666-.01a2.03 2.03 0 0 0 .408-.075c.59-.18.975-.698.976-1.313v-1.981c0-.128-.01-.254-.034-.38 0 .078-.029-.641-.724-.998z\"/></svg>"};
function siteIcon(site){
 const node=el('span','site-icon');node.setAttribute('aria-hidden','true');
 const file=Object.hasOwn(localBrandIcons,site.brand)?localBrandIcons[site.brand]:null;
 if(file){node.style.background='#fff';node.innerHTML=brandSvg[file];return node;}
 const b=Object.hasOwn(brands,site.brand)?brands[site.brand]:null;
 if(b){node.style.background=b.bg;node.style.color=b.fg;if(b.svg)node.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${b.svg}</svg>`;else if(site.brand==='rabbit'){const img=el('img');img.src='assets/favicon.svg';img.alt='';node.append(img);}else node.textContent=b.text;}
 else{const hash=[...site.name].reduce((n,c)=>n+c.charCodeAt(0),0);const colors=customColors[hash%customColors.length];node.style.background=colors[0];node.style.color=colors[1];node.textContent=[...site.name][0].toUpperCase();}
 return node;
}
function selectCategory(id){currentCategory=id;$('search-input').value='';hideSearch();renderCategories();renderSites();}
function renderCategories(){
 if(currentCategory!=='all'&&!state.categories.some(c=>c.id===currentCategory))currentCategory='all';
 const tabs=$('category-tabs'),scroll=tabs.scrollLeft;
 const categories=[{id:'all',name:'全部',icon:'grid'},...state.categories];
 tabs.replaceChildren();
 for(const c of categories){
   const tab=el('button',c.id===currentCategory?'active':'',c.name);
   tab.type='button';tab.setAttribute('aria-pressed',String(c.id===currentCategory));
   if(c.id!=='all'){tab.title='右键编辑分类';tab.addEventListener('contextmenu',e=>{e.preventDefault();openGroup(c.id);});}
   const count=c.id==='all'?state.sites.length:state.sites.filter(s=>s.category===c.id).length;
   const number=el('span','category-number',String(count));number.setAttribute('aria-hidden','true');tab.append(number);
   tab.setAttribute('aria-label',c.name);tab.onclick=()=>selectCategory(c.id);tabs.append(tab);
 }
 const add=el('button','category-add','＋');add.title='添加分类';add.setAttribute('aria-label','添加分类');add.onclick=()=>openGroup();tabs.append(add);tabs.scrollLeft=scroll;
}
const knownHosts=new Map(defaults().sites.map(site=>[hostname(site.url),site.brand]));
function inferredBrand(url){return knownHosts.get(hostname(url))||'';}
function hostname(url){try{return new URL(url).hostname.replace(/^www\./,'');}catch{return '';}}
function recordVisit(id){state.recent=[id,...state.recent.filter(x=>x!==id)].slice(0,12);persist();}
function launchSite(site){recordVisit(site.id);hideSearch();if(state.openMode==='same')location.href=site.url;else window.open(site.url,'_blank','noopener,noreferrer');}
function renderSites(){
 const grid=$('links-grid');grid.replaceChildren();grid.classList.toggle('editing',editing);
 const query=state.engine==='local'?$('search-input').value.trim().toLowerCase():'';
 const sites=state.sites.filter(s=>(currentCategory==='all'||s.category===currentCategory)&&(!query||(s.name+' '+s.url).toLowerCase().includes(query)));
 for(const site of sites){
   const item=el('div','site-item');item.dataset.id=site.id;item.draggable=editing;
   const link=el('a','site-link');link.href=site.url;link.target=state.openMode==='same'?'_self':'_blank';link.rel='noopener noreferrer';link.title=site.url+' · 右键编辑';link.draggable=false;
   const name=el('span','site-ident');name.append(el('span','site-name',site.name),el('span','site-domain',hostname(site.url)));
   link.append(siteIcon(site),name);
   link.addEventListener('contextmenu',e=>{e.preventDefault();openSite(site.id);});
   link.onclick=e=>{if(editing){e.preventDefault();openSite(site.id);}else recordVisit(site.id);};
   const edit=el('button','site-edit');edit.innerHTML=icon('edit');edit.setAttribute('aria-label','编辑'+site.name);edit.onclick=()=>openSite(site.id);item.append(link,edit);
   item.addEventListener('dragstart',e=>{if(!editing)return;dragId=site.id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',site.id);item.classList.add('dragging');});
   item.addEventListener('dragend',()=>{dragId=null;grid.querySelectorAll('.dragging,.drag-over').forEach(n=>n.classList.remove('dragging','drag-over'));});
   item.addEventListener('dragover',e=>{if(editing&&dragId&&dragId!==site.id){e.preventDefault();item.classList.add('drag-over');}});
   item.addEventListener('dragleave',()=>item.classList.remove('drag-over'));
   item.addEventListener('drop',e=>{e.preventDefault();if(!editing||!dragId||dragId===site.id)return;const from=state.sites.findIndex(s=>s.id===dragId),target=state.sites.findIndex(s=>s.id===site.id);if(from<0||target<0)return;const [moved]=state.sites.splice(from,1);state.sites.splice(target,0,moved);persist();dragId=null;renderSites();});grid.append(item);
 }
 if(!sites.length&&query)grid.append(el('p','empty-links','没有匹配的网站'));
 const add=el('button','add-item site-item');const tile=el('span','site-icon site-add');tile.innerHTML=icon('plus');add.append(tile,el('span','site-name','添加网站'));add.onclick=()=>openSite();grid.append(add);
 $('site-count').textContent=query?`找到 ${sites.length} 个网站`:`${sites.length} 个网站`;
 $('sorting-tip').textContent=editing?'拖动排序 · 点击图标编辑':'';
 $('edit-group').hidden=!editing||currentCategory==='all';$('edit-toggle').querySelector('span').textContent=editing?'完成':'编辑';$('edit-toggle').setAttribute('aria-pressed',String(editing));
}
function openDialog(id){hideSearch();closeEngineMenu();const dialog=$(id);if(!dialog.open)dialog.showModal();}
document.querySelectorAll('[data-dialog]').forEach(b=>b.onclick=()=>{if(b.closest('#tools-dialog'))$('tools-dialog').close();openDialog(b.dataset.dialog);});
document.querySelectorAll('.close-dialog').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
function openSite(id){const site=state.sites.find(s=>s.id===id);$('site-id').value=site?.id||'';$('site-name').value=site?.name||'';$('site-url').value=site?.url||'';$('site-dialog-title').textContent=site?'编辑网站':'添加网站';$('site-error').textContent='';$('edit-position').hidden=!site;const options=state.categories.map(c=>{const o=el('option','',c.name);o.value=c.id;return o;});$('site-category').replaceChildren(...options);$('site-category').value=site?.category||(currentCategory==='all'?state.categories[0]?.id:currentCategory);if(!state.categories.length){toast('请先创建一个分类');openGroup();return;}openDialog('site-dialog');}
$('edit-group').onclick=()=>openGroup(currentCategory);$('edit-toggle').onclick=()=>{editing=!editing;renderSites();};
$('site-form').onsubmit=e=>{e.preventDefault();const name=$('site-name').value.trim();const url=safeUrl($('site-url').value);if(!name||!url){$('site-error').textContent='请输入名称和有效的网址，例如 https://example.com';return;}const id=$('site-id').value;const existing=state.sites.find(s=>s.id===id);const category=$('site-category').value;if(!state.categories.some(c=>c.id===category))return;const site={id:id||uid(),name,url,category,brand:existing&&new URL(existing.url).hostname===new URL(url).hostname?existing.brand:inferredBrand(url)};if(existing)Object.assign(existing,site);else{if(state.sites.length>=500){toast('最多可收藏 500 个网站');return;}state.sites.push(site);}const saved=persist();$('site-dialog').close();if(currentCategory!=='all'&&currentCategory!==category)currentCategory=category;renderCategories();renderSites();if(saved)toast(existing?'网址已更新':'已添加网站');};
$('delete-site').onclick=()=>{const id=$('site-id').value;state.sites=state.sites.filter(s=>s.id!==id);state.recent=state.recent.filter(x=>x!==id);persist();$('site-dialog').close();renderCategories();renderSites();toast('已移除网址');};
$('move-first').onclick=()=>{const i=state.sites.findIndex(s=>s.id===$('site-id').value);if(i<0)return;state.sites.unshift(...state.sites.splice(i,1));persist();$('site-dialog').close();renderSites();toast('已移到最前');};
function moveSite(delta){const i=state.sites.findIndex(s=>s.id===$('site-id').value);if(i<0)return;const category=state.sites[i].category;let next=i+delta;while(next>=0&&next<state.sites.length&&currentCategory!=='all'&&state.sites[next].category!==category)next+=delta;if(next<0||next>=state.sites.length)return;const [item]=state.sites.splice(i,1);state.sites.splice(next,0,item);persist();renderSites();toast('顺序已调整');}
$('move-prev').onclick=()=>moveSite(-1);$('move-next').onclick=()=>moveSite(1);
function openGroup(id){
 const group=state.categories.find(g=>g.id===id);$('group-edit-id').value=group?.id||'';$('group-name').value=group?.name||'';$('group-dialog-title').textContent=group?'编辑分类':'添加分类';$('group-submit').textContent=group?'保存分类':'创建分类';
 $('group-remove').hidden=!group||state.categories.length<2;$('group-target').replaceChildren(...state.categories.filter(g=>g.id!==id).map(g=>{const option=el('option','',g.name);option.value=g.id;return option;}));openDialog('group-dialog');
}
$('group-form').onsubmit=e=>{e.preventDefault();const name=$('group-name').value.trim(),id=$('group-edit-id').value;if(!name)return;if(state.categories.some(c=>c.name===name&&c.id!==id)){toast('分类名称已存在');return;}if(id){const group=state.categories.find(c=>c.id===id);if(group)group.name=name;}else{if(state.categories.length>=50){toast('最多可添加 50 个分类');return;}const next=uid();state.categories.push({id:next,name,icon:'grid'});currentCategory=next;}persist();$('group-dialog').close();renderCategories();renderSites();toast('分类已保存');};
$('delete-group').onclick=()=>{const id=$('group-edit-id').value,target=$('group-target').value;if(!id||!target||id===target||!state.categories.some(g=>g.id===target))return;state.sites.forEach(s=>{if(s.category===id)s.category=target;});state.categories=state.categories.filter(g=>g.id!==id);if(currentCategory===id)currentCategory=target;persist();$('group-dialog').close();renderCategories();renderSites();toast('分类已删除，网址已迁移');};
const engines={bing:'https://www.bing.com/search?q=',google:'https://www.google.com/search?q=',baidu:'https://www.baidu.com/s?wd='};
const engineNames={bing:'必应',google:'Google',baidu:'百度',local:'收藏'};
function syncEngineMenu(){
 $('engine-label').textContent=engineNames[state.engine];$('engine-trigger').setAttribute('aria-label','搜索引擎：'+engineNames[state.engine]);
 document.querySelectorAll('[data-engine]').forEach(button=>button.setAttribute('aria-checked',String(button.dataset.engine===state.engine)));
}
function closeEngineMenu(restore=false){$('engine-menu').hidden=true;$('engine-trigger').setAttribute('aria-expanded','false');if(restore)$('engine-trigger').focus();}
function openEngineMenu(focus=false){hideSearch();$('engine-menu').hidden=false;$('engine-trigger').setAttribute('aria-expanded','true');if(focus)document.querySelector('[data-engine="'+state.engine+'"]').focus();}
$('engine-trigger').onclick=()=>{$('engine-menu').hidden?openEngineMenu():closeEngineMenu();};
$('engine-trigger').addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();openEngineMenu(true);}});
document.querySelectorAll('[data-engine]').forEach(button=>{button.onclick=()=>{state.engine=button.dataset.engine;$('search-engine').value=state.engine;persist();syncEngineMenu();closeEngineMenu();$('search-input').placeholder=state.engine==='local'?'搜索收藏':'搜索网页或打开网站';renderSites();$('search-input').focus();};button.onkeydown=event=>{const buttons=[...document.querySelectorAll('[data-engine]')],i=buttons.indexOf(button);let index;if(event.key==='ArrowDown')index=(i+1)%buttons.length;else if(event.key==='ArrowUp')index=(i+buttons.length-1)%buttons.length;else if(event.key==='Home')index=0;else if(event.key==='End')index=buttons.length-1;else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeEngineMenu(true);return;}else if(event.key==='Tab'){closeEngineMenu();return;}else return;event.preventDefault();buttons[index].focus();};});
document.addEventListener('pointerdown',event=>{if(!event.target.closest('.engine-wrap'))closeEngineMenu();});
$('engine-trigger').addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();closeEngineMenu();}});
let searchItems=[],selectedResult=-1;
function hideSearch(){const pop=$('search-popover');pop.hidden=true;$('search-input').setAttribute('aria-expanded','false');$('search-input').removeAttribute('aria-activedescendant');selectedResult=-1;}
function directAddress(query){return !/\s/.test(query)&&/^(?:https?:\/\/|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:[\/:?#]|$))/.test(query)?safeUrl(query):null;}
function resultScore(site,q){const name=site.name.toLowerCase(),domain=hostname(site.url).toLowerCase();return name===q?0:domain===q?1:name.startsWith(q)?2:domain.startsWith(q)?3:name.includes(q)?4:site.url.toLowerCase().includes(q)?5:99;}
function selectResult(index){selectedResult=index;const options=[...$('search-results').children];options.forEach((row,i)=>row.setAttribute('aria-selected',String(i===index)));if(index>=0&&options[index]){$('search-input').setAttribute('aria-activedescendant',options[index].id);options[index].scrollIntoView({block:'nearest'});}else $('search-input').removeAttribute('aria-activedescendant');}
function runResult(item){if(item.site)launchSite(item.site);else if(item.url){hideSearch();location.href=item.url;}}
function showSearch(){
 closeEngineMenu();
 const input=$('search-input'),q=input.value.trim(),lower=q.toLowerCase(),list=$('search-results');
 if(document.querySelector('dialog[open]'))return;
 const recent=state.recent.map(id=>state.sites.find(site=>site.id===id)).filter(Boolean);
 const matches=q?state.sites.map(site=>({site,score:resultScore(site,lower)})).filter(x=>x.score<99).sort((a,b)=>a.score-b.score).slice(0,6).map(x=>x.site):(recent.length?recent:state.sites).slice(0,5);
 searchItems=matches.map(site=>({site,title:site.name,detail:hostname(site.url)}));
 if(q&&state.engine!=='local'){const address=directAddress(q);searchItems.push({url:address||engines[state.engine]+encodeURIComponent(q),title:address?'打开 '+hostname(address):`在${engineNames[state.engine]}中搜索「${q}」`,detail:address||'网页搜索'});}
 $('search-results-label').textContent=q?'搜索结果':recent.length?'最近访问':'常用网站';list.replaceChildren();selectedResult=-1;
 if(!searchItems.length){list.append(el('div','search-result-empty','没有匹配的网站'));}
 searchItems.forEach((item,index)=>{const row=el('div','search-result'+(item.site?'':' web'));row.id=`search-result-${index}`;row.setAttribute('role','option');row.setAttribute('aria-selected','false');const symbol=item.site?siteIcon(item.site):el('span','site-icon');if(!item.site)symbol.innerHTML=icon('search');const copy=el('span','result-copy');copy.append(el('strong','',item.title),el('small','',item.detail));row.append(symbol,copy);const arrow=el('span','result-go');arrow.innerHTML=icon('arrow-right');row.append(arrow);row.addEventListener('pointerdown',e=>e.preventDefault());row.onclick=()=>runResult(item);list.append(row);});
 $('search-popover').hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');
}
$('search-engine').value=state.engine;$('search-engine').onchange=()=>{state.engine=$('search-engine').value;persist();$('search-input').placeholder=state.engine==='local'?'搜索收藏':'搜索网页或打开网站';renderSites();$('search-input').focus();showSearch();};
$('search-form').onsubmit=e=>{e.preventDefault();const query=$('search-input').value.trim();if(!$('search-popover').hidden&&selectedResult>=0&&searchItems[selectedResult]){runResult(searchItems[selectedResult]);return;}if(!query){$('search-input').focus();showSearch();return;}if(state.engine==='local'){if(searchItems[0]?.site)runResult(searchItems[0]);else showSearch();return;}location.href=directAddress(query)||engines[state.engine]+encodeURIComponent(query);};
$('search-input').oninput=()=>{if(state.engine==='local')renderSites();showSearch();};$('search-input').addEventListener('focus',showSearch);
$('search-input').addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('search-popover').hidden){e.preventDefault();e.stopPropagation();hideSearch();return;}if(!['ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();if($('search-popover').hidden)showSearch();if(!searchItems.length)return;const step=e.key==='ArrowDown'?1:-1;const next=selectedResult<0?(step===1?0:searchItems.length-1):(selectedResult+step+searchItems.length)%searchItems.length;selectResult(next);});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-area'))hideSearch();});
$('search-input').addEventListener('blur',e=>{if(!e.relatedTarget?.closest('.search-area'))hideSearch();});
function dayKey(){const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;}
let lastDate='';function updateClock(){
 const d=new Date();const formatted=d.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',...(state.showSeconds?{second:'2-digit'}:{}),hour12:false});if($('clock').textContent!==formatted)$('clock').textContent=formatted;
 const key=dayKey();if(key!==lastDate){lastDate=key;$('date-label').textContent=d.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});$('calendar-month').textContent=d.toLocaleDateString('zh-CN',{year:'numeric',month:'long'});$('calendar-day').textContent=String(d.getDate());$('calendar-week').textContent=d.toLocaleDateString('zh-CN',{weekday:'long'});
 const grid=$('month-grid');grid.replaceChildren(...['一','二','三','四','五','六','日'].map(day=>el('span','week-heading',day)));const first=new Date(d.getFullYear(),d.getMonth(),1),offset=(first.getDay()+6)%7,days=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();for(let i=0;i<offset;i++)grid.append(el('span','',''));for(let i=1;i<=days;i++){const cell=el('span',i===d.getDate()?'today':'',String(i));if(i===d.getDate())cell.setAttribute('aria-current','date');grid.append(cell);}}
}
function renderTodos(){const list=$('todo-list');list.replaceChildren();if(!state.todos.length){const empty=el('div','todo-empty','暂无待办');empty.append(el('span','',''));list.append(empty);}for(const todo of state.todos){const row=el('div','todo-row'+(todo.done?' done':''));const check=el('button','todo-check');check.innerHTML=icon('check');check.setAttribute('role','checkbox');check.setAttribute('aria-checked',String(todo.done));check.setAttribute('aria-label',todo.text);check.onclick=()=>{todo.done=!todo.done;persist();renderTodos();};const text=el('span','todo-text',todo.text);const remove=el('button','todo-delete');remove.innerHTML=icon('close');remove.setAttribute('aria-label','删除待办：'+todo.text);remove.onclick=()=>{state.todos=state.todos.filter(t=>t.id!==todo.id);persist();renderTodos();};row.append(check,text,remove);list.append(row);}const done=state.todos.filter(t=>t.done).length;$('todo-count').textContent=`${done} / ${state.todos.length}`;$('todo-summary').textContent=state.todos.length&&done===state.todos.length?'已全部完成':'';$('clear-done').disabled=done===0;const pending=state.todos.length-done;$('todo-badge').hidden=pending===0;$('todo-badge').textContent=String(pending);}
$('todo-form').onsubmit=e=>{e.preventDefault();const text=$('todo-input').value.trim();if(!text)return;if(state.todos.length>=500){toast('待办已达上限，请清理已完成事项');return;}state.todos.push({id:uid(),text,done:false});persist();$('todo-input').value='';renderTodos();$('todo-list').scrollTop=$('todo-list').scrollHeight;};
$('clear-done').onclick=()=>{state.todos=state.todos.filter(t=>!t.done);persist();renderTodos();};
$('note').value=state.note;$('note').oninput=()=>{state.note=$('note').value;$('note-length').textContent=state.note.length+' 字';$('note-state').textContent='正在保存';clearTimeout(saveNoteTimeout);saveNoteTimeout=setTimeout(()=>{saveNoteTimeout=null;$('note-state').textContent=persist()?'已保存':'保存失败，请导出';},250);};
window.addEventListener('pagehide',()=>{if(saveNoteTimeout){clearTimeout(saveNoteTimeout);persist();saveNoteTimeout=null;}});
function renderAppearance(){
 const root=document.documentElement;root.dataset.theme=state.theme;root.dataset.layout=state.layout;root.dataset.domains=String(state.showDomains);root.dataset.seconds=String(state.showSeconds);
 root.style.setProperty('--wall-scale',String(1+state.blur*.003));root.style.setProperty('--dim',String((100-state.brightness)/150));root.style.setProperty('--icon-size',`${state.iconSize}px`);root.style.setProperty('--wall-blur',`${state.blur}px`);
 $('brightness').value=state.brightness;$('brightness-value').textContent=state.brightness+'%';$('icon-size').value=state.iconSize;$('icon-size-value').textContent=state.iconSize+'px';$('wallpaper-blur').value=state.blur;$('blur-value').textContent=state.blur+'px';$('show-seconds').checked=state.showSeconds;$('show-domains').checked=state.showDomains;
 document.querySelectorAll('button[data-theme],button[data-layout],button[data-open-mode]').forEach(b=>{const active=b.dataset.theme===state.theme||b.dataset.layout===state.layout||b.dataset.openMode===state.openMode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 const toggle=$('layout-toggle');toggle.innerHTML=icon(state.layout==='grid'?'list':'grid');const title=state.layout==='grid'?'切换列表视图':'切换图标视图';toggle.title=title;toggle.setAttribute('aria-label',title);updateClock();
}
function renderPreferences(){syncEngineMenu();renderAppearance();window.RabbitWallpapers.render(state);$('display-name').value=state.name;$('brand-name').textContent=state.name;document.querySelectorAll('[data-scene]').forEach(b=>b.classList.toggle('active',state.wallpaper.kind==='builtin'&&b.dataset.scene===state.scene));$('search-engine').value=state.engine;syncEngineMenu();}
function changeAppearance(key,value){state[key]=value;persist();renderAppearance();if(key==='layout'||key==='openMode')renderSites();}
$('display-name').onchange=()=>{state.name=$('display-name').value.trim().slice(0,20)||'兔子';$('brand-name').textContent=state.name;persist();};
$('brightness').oninput=()=>changeAppearance('brightness',Number($('brightness').value));$('icon-size').oninput=()=>changeAppearance('iconSize',Number($('icon-size').value));$('wallpaper-blur').oninput=()=>changeAppearance('blur',Number($('wallpaper-blur').value));$('show-seconds').onchange=()=>changeAppearance('showSeconds',$('show-seconds').checked);$('show-domains').onchange=()=>changeAppearance('showDomains',$('show-domains').checked);
document.querySelectorAll('button[data-theme]').forEach(b=>b.onclick=()=>changeAppearance('theme',b.dataset.theme));document.querySelectorAll('button[data-layout]').forEach(b=>b.onclick=()=>changeAppearance('layout',b.dataset.layout));document.querySelectorAll('button[data-open-mode]').forEach(b=>b.onclick=()=>changeAppearance('openMode',b.dataset.openMode));$('layout-toggle').onclick=()=>changeAppearance('layout',state.layout==='grid'?'list':'grid');
$('settings-wallpaper').onclick=()=>{$('settings-dialog').close();document.querySelector('[data-dialog="wallpaper-dialog"]').click();};
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{state.scene=b.dataset.scene;state.wallpaper={kind:'builtin',provider:'custom'};persist();renderPreferences();$('wallpaper-status').textContent='已应用';});
$('wallpaper-upload').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024)throw Error('请选择 15MB 以内的 JPG、PNG 或 WebP 照片');const bitmap=await createImageBitmap(file);const scale=Math.min(1,1920/bitmap.width,1440/bitmap.height);const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const data=canvas.toDataURL('image/jpeg',.8);if(data.length>2500000)throw Error('这张照片过大，请选择较小的图片');const previous={scene:state.scene,customWallpaper:state.customWallpaper,wallpaper:state.wallpaper};state.customWallpaper=data;state.scene='custom';state.wallpaper={kind:'builtin',provider:'custom'};if(!persist()){Object.assign(state,previous);return;}renderPreferences();toast('壁纸已更换');}catch(error){toast(error.message||'无法读取这张照片');}e.target.value='';};
function setFocus(value){hideSearch();document.body.classList.toggle('focus-view',value);$('focus-view').setAttribute('aria-pressed',String(value));}
$('focus-view').onclick=()=>setFocus(!document.body.classList.contains('focus-view'));$('clock-button').onclick=()=>setFocus(!document.body.classList.contains('focus-view'));$('exit-focus').onclick=()=>setFocus(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.querySelector('dialog[open]'))return;setFocus(false);if(editing){editing=false;renderSites();}return;}const inField=['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);if((e.key==='/'&&!inField)||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){if(document.querySelector('dialog[open]'))return;e.preventDefault();$('search-input').focus();$('search-input').select();}});
function timerTick(){const t=state.timer;if(t.running&&t.endAt){t.remaining=Math.max(0,Math.ceil((t.endAt-Date.now())/1000));if(t.remaining===0){t.running=false;t.endAt=null;if(t.minutes===25){const day=dayKey();if(state.sessions.day!==day)state.sessions={day,count:0};state.sessions.count++;}persist();toast(t.minutes===25?'专注结束':'休息结束');}}renderTimer();}
function renderTimer(){const t=state.timer;const seconds=t.remaining;$('focus-toolbar-label').textContent=t.running?`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`:'计时';$('timer').textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;$('ring-progress').style.strokeDashoffset=String(508.938*(1-seconds/(t.minutes*60)));$('timer-caption').textContent=seconds===0?'计时结束':t.running?(t.minutes===25?'专注中':'休息中'):'准备开始';$('timer-start').querySelector('span').textContent=t.running?'暂停':seconds===0?'重新开始':seconds<t.minutes*60?'继续计时':t.minutes===25?'开始专注':'开始休息';$('timer-start').querySelector('svg').innerHTML=t.running?'<path d="M8 5v14M16 5v14"/>':'<use href="#i-play"/>';$('timer-start').setAttribute('aria-pressed',String(t.running));document.querySelectorAll('[data-minutes]').forEach(b=>b.classList.toggle('active',Number(b.dataset.minutes)===t.minutes));$('session-count').textContent=state.sessions.day===dayKey()&&state.sessions.count?`今天已完成 ${state.sessions.count} 段专注`:'';}
$('timer-start').onclick=()=>{const t=state.timer;if(t.running){t.remaining=Math.max(0,Math.ceil((t.endAt-Date.now())/1000));t.running=false;t.endAt=null;}else{if(t.remaining<=0)t.remaining=t.minutes*60;t.running=true;t.endAt=Date.now()+t.remaining*1000;}persist();renderTimer();};
$('timer-reset').onclick=()=>{state.timer={minutes:state.timer.minutes,remaining:state.timer.minutes*60,running:false,endAt:null};persist();renderTimer();};
document.querySelectorAll('[data-minutes]').forEach(b=>b.onclick=()=>{const minutes=Number(b.dataset.minutes);state.timer={minutes,remaining:minutes*60,running:false,endAt:null};persist();renderTimer();});
$('export-data').onclick=()=>{clearTimeout(saveNoteTimeout);saveNoteTimeout=null;state.note=$('note').value;persist();const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download=`rabbit-newtab-backup-${new Date().toLocaleDateString('sv-SE')}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('备份已导出');};
$('import-data').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>5*1024*1024)throw Error('备份文件过大');pendingImport=normalize(JSON.parse(await file.text()));openDialog('confirm-dialog');}catch(error){pendingImport=null;toast(error instanceof SyntaxError?'这不是有效的 JSON 备份文件':error.message);}e.target.value='';};
$('confirm-import').onclick=()=>{if(!pendingImport)return;const previous=state;state=pendingImport;if(!persist()){state=previous;return;}pendingImport=null;currentCategory='all';editing=false;$('confirm-dialog').close();$('settings-dialog').close();renderAll();toast('备份已恢复');};
window.addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;try{state=normalize(JSON.parse(e.newValue));renderAll();}catch{/* Keep the current view when another tab writes invalid data. */}});
function renderAll(){renderPreferences();renderCategories();renderSites();renderTodos();if(document.activeElement!==$('note'))$('note').value=state.note;$('note-length').textContent=state.note.length+' 字';$('search-input').placeholder=state.engine==='local'?'搜索收藏':'搜索网页或打开网站';timerTick();}
renderAll();setInterval(()=>{updateClock();timerTick();},1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateClock();timerTick();}});
const APP_VERSION='2.1.1';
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
  clearTimeout(saveNoteTimeout);saveNoteTimeout=null;state.note=$('note').value;
  if(!persist())return;
  const url=new URL(location.href);url.searchParams.set('_r',String(Date.now()));location.replace(url.href);
};
setInterval(()=>checkForUpdate(),60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkForUpdate();});
checkForUpdate();

// A readiness message lets the new-tab shell recover when the remote page cannot load.
if(window.parent!==window){window.parent.postMessage({type:'rabbit-newtab-ready',version:APP_VERSION},'*');}

window.RabbitWallpapers.init({getState:()=>state,toast,update:wallpaper=>{const previous=state.wallpaper;state.wallpaper=window.RabbitWallpapers.normalize(wallpaper);if(persist()){document.querySelectorAll('[data-scene]').forEach(b=>b.classList.toggle('active',state.wallpaper.kind==='builtin'&&b.dataset.scene===state.scene));return true;}state.wallpaper=previous;return false;}});
