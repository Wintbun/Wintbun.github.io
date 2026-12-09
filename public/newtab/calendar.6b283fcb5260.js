'use strict';
window.RabbitCalendar=(()=>{
 const $=id=>document.getElementById(id),today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);};
 let selected=today(),view=new Date(selected.getFullYear(),selected.getMonth(),1,12),opened=false;
 const same=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
 const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const fmt=(d,options)=>d.toLocaleDateString('zh-CN',options);
 const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 function info(d){const solar=Solar.fromYmd(d.getFullYear(),d.getMonth()+1,d.getDate()),lunar=solar.getLunar();const term=lunar.getJieQi();const festivals=[...new Set([...solar.getFestivals(),...lunar.getFestivals()])];return{solar,lunar,term,festivals,short:term||festivals[0]||(lunar.getDay()===1?lunar.getMonthInChinese()+'月':lunar.getDayInChinese())};}
 function weekNumber(d){const date=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));date.setUTCDate(date.getUTCDate()+4-(date.getUTCDay()||7));return Math.ceil((((date-new Date(Date.UTC(date.getUTCFullYear(),0,1)))/86400000)+1)/7);}
 function select(d,focus=false){if(d.getFullYear()<1900||d.getFullYear()>2100)return;selected=d;view=new Date(d.getFullYear(),d.getMonth(),1,12);render();if(focus)$('month-grid').querySelector('[aria-pressed=true]')?.focus();}
 function shift(amount){const target=new Date(view.getFullYear(),view.getMonth()+amount,1,12);if(target.getFullYear()<1900||target.getFullYear()>2100)return;const day=Math.min(selected.getDate(),new Date(target.getFullYear(),target.getMonth()+1,0).getDate());select(new Date(target.getFullYear(),target.getMonth(),day,12));}
 function details(){
  const d=selected,{lunar,term,festivals}=info(d),now=today();
  $('calendar-day').textContent=String(d.getDate());$('calendar-week').textContent=fmt(d,{weekday:'long'});$('calendar-selected-date').textContent=fmt(d,{year:'numeric',month:'long'});
  $('calendar-lunar').textContent='农历'+lunar.getMonthInChinese()+'月'+lunar.getDayInChinese();$('calendar-zodiac').textContent=lunar.getYearInGanZhi()+'年 · '+lunar.getYearShengXiao()+'年';
  $('calendar-ganzhi').textContent=lunar.getMonthInGanZhi()+'月 · '+lunar.getDayInGanZhi()+'日';
  const days=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,1))/86400000)+1,yearDays=new Date(d.getFullYear(),1,29).getMonth()===1?366:365;
  $('calendar-day-number').textContent='第 '+days+' 天';$('calendar-week-number').textContent='第 '+weekNumber(d)+' 周';$('calendar-year-progress').value=days;$('calendar-year-progress').max=yearDays;$('calendar-year-caption').textContent='全年进度 '+(days/yearDays*100).toFixed(1)+'%';
  const badges=$('calendar-badges');badges.replaceChildren();if(same(d,now))badges.append(node('span','calendar-badge','今天'));if(term)badges.append(node('span','calendar-badge term',term));for(const festival of festivals)badges.append(node('span','calendar-badge festival',festival));if(!term&&!festivals.length)badges.append(node('span','calendar-ordinary',d.getDay()===0||d.getDay()===6?'周末':'平日'));
  const next=lunar.getNextJieQi(true);if(next){const sol=next.getSolar();const delta=Math.round((Date.UTC(sol.getYear(),sol.getMonth()-1,sol.getDay())-Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))/86400000);$('calendar-next-term').textContent=next.getName()+' · '+sol.getMonth()+'月'+sol.getDay()+'日'+(delta>0?'（'+delta+'天后）':'');}
 }
 function render(){
  const now=today(),year=view.getFullYear(),month=view.getMonth(),first=new Date(year,month,1,12),start=new Date(year,month,1-(first.getDay()+6)%7,12);
  $('calendar-month').textContent=fmt(view,{year:'numeric',month:'long'});$('calendar-prev-year').disabled=year<=1900;$('calendar-next-year').disabled=year>=2100;$('calendar-prev').disabled=year===1900&&month===0;$('calendar-next').disabled=year===2100&&month===11;
  const grid=$('month-grid');grid.replaceChildren(...['一','二','三','四','五','六','日'].map((day,i)=>node('span','week-heading'+(i>=5?' weekend':''),day)));
  for(let i=0;i<42;i++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i,12),data=info(d),button=node('button','calendar-cell'+(d.getMonth()!==month?' adjacent':'')+(d.getDay()===0||d.getDay()===6?' weekend':'')+(same(d,now)?' today':''));
   button.type='button';button.dataset.date=key(d);button.tabIndex=same(d,selected)?0:-1;button.setAttribute('aria-pressed',String(same(d,selected)));if(same(d,now))button.setAttribute('aria-current','date');
   button.setAttribute('aria-label',fmt(d,{year:'numeric',month:'long',day:'numeric',weekday:'long'})+'，农历'+data.lunar.getMonthInChinese()+'月'+data.lunar.getDayInChinese()+[data.term,...data.festivals].filter(Boolean).map(x=>'，'+x).join(''));
   button.title=button.getAttribute('aria-label');button.append(node('span','solar-number',String(d.getDate())),node('span','lunar-number'+(data.term?' term':data.festivals.length?' festival':''),data.short));button.onclick=()=>select(d);button.disabled=d.getFullYear()<1900||d.getFullYear()>2100;grid.append(button);
  }
  const events=$('calendar-events');events.replaceChildren();for(let i=1;i<=new Date(year,month+1,0).getDate();i++){const d=new Date(year,month,i,12),data=info(d);const labels=[data.term,...data.festivals].filter(Boolean);if(!labels.length)continue;const button=node('button','calendar-event');button.type='button';button.append(node('span','event-date',String(month+1).padStart(2,'0')+'.'+String(i).padStart(2,'0')),node('span','',labels.join(' · ')));button.onclick=()=>select(d);events.append(button);}
  if(!events.children.length)events.append(node('p','calendar-ordinary','本月暂无节日与节气'));
  details();
 }
 $('calendar-prev').onclick=()=>shift(-1);$('calendar-next').onclick=()=>shift(1);$('calendar-prev-year').onclick=()=>shift(-12);$('calendar-next-year').onclick=()=>shift(12);$('calendar-today').onclick=()=>select(today());
 $('month-grid').addEventListener('keydown',e=>{let amount=0;if(e.key==='ArrowLeft')amount=-1;else if(e.key==='ArrowRight')amount=1;else if(e.key==='ArrowUp')amount=-7;else if(e.key==='ArrowDown')amount=7;else if(e.key==='Home')amount=-(selected.getDay()+6)%7;else if(e.key==='End')amount=6-(selected.getDay()+6)%7;else if(e.key==='PageUp'||e.key==='PageDown'){e.preventDefault();shift((e.key==='PageUp'?-1:1)*(e.shiftKey?12:1));$('month-grid').querySelector('[aria-pressed=true]')?.focus();return;}else return;e.preventDefault();select(new Date(selected.getFullYear(),selected.getMonth(),selected.getDate()+amount,12),true);});
 return{open(){opened=true;select(today());},refresh(){if(opened)render();}};
})();
