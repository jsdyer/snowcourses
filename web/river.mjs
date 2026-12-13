import {byId,element,option,csvDownload} from './shared.mjs';
import {labels,joinSpring,peaks} from './river-model.mjs';
const el=id=>byId('river-'+id);
const fmt=n=>n==null?'gap':n.toLocaleString('en-CA',{maximumFractionDigits:2});
const short=i=>new Date('2000-'+labels[i]+'T12:00Z').toLocaleDateString('en-CA',{month:'short',day:'numeric',timeZone:'UTC'});
function svg(tag,props,text){
 const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [key,value] of Object.entries(props))n.setAttribute(key,value);
 if(text!==undefined)n.textContent=text;
 return n;
}
function chart(parent,series,key,focus){
 const width=Math.max(parent.clientWidth,242),lo=55,hi=width-10;
 const ceiling=Math.max(1,...series.flatMap(s=>s.days.map(d=>d[key]??0)));
 const x=i=>lo+(hi-lo)*i/(labels.length-1),y=v=>133-121*v/ceiling;
 const plot=svg('svg',{viewBox:'0 0 '+width+' 163',role:'img','aria-label':(key==='snow'?'Snow water in mm':'River flow in cubic metres per second')+' from March to July. Use date slider for values.'});
 for(const v of [0,ceiling/2,ceiling]){
  plot.append(svg('line',{x1:lo,x2:hi,y1:y(v),y2:y(v),stroke:'#bdcdd0'}),svg('text',{x:lo-5,y:y(v)+4,'text-anchor':'end'},fmt(v)));
 }
 for(const [i,month] of [[0,'Mar'],[31,'Apr'],[61,'May'],[92,'Jun'],[122,'Jul']]){
  plot.append(svg('line',{x1:x(i),x2:x(i),y1:12,y2:133,stroke:'#dae4e7'}),svg('text',{x:x(i),y:153},month));
 }
 const cursor=svg('line',{y1:8,y2:136,stroke:'#17323d','stroke-width':1.7});
 const markers=[];
 series.forEach((s,j)=>{
  const color=j?'#a74911':'#006386';
  let d='',join=false;
  s.days.forEach((day,i)=>{
   if(day[key]===null){join=false;return}
   d+=(join?'L':'M')+x(i)+' '+y(day[key])+' ';join=true;
   if(s.days[i-1]?.[key]==null&&s.days[i+1]?.[key]==null)plot.append(svg('circle',{cx:x(i),cy:y(day[key]),r:2,fill:color}));
  });
  plot.append(svg('path',{d,stroke:color,'stroke-width':2.5,fill:'none','stroke-dasharray':j?'6 3':'none'}));
  markers.push(svg('circle',{fill:color,r:5,stroke:'white'}));
 });
 plot.append(cursor,...markers);parent.replaceChildren(plot);
 plot.onclick=e=>{
  const p=(e.clientX-plot.getBoundingClientRect().left)*width/plot.getBoundingClientRect().width;
  focus(Math.max(0,Math.min(labels.length-1,Math.round((p-lo)/(hi-lo)*(labels.length-1)))));
 };
 return i=>{
  for(const a of ['x1','x2'])cursor.setAttribute(a,x(i));
  markers.forEach((m,j)=>{const v=series[j].days[i][key];m.setAttribute('cx',x(i));m.setAttribute('cy',v===null?-20:y(v));});
 };
}
export async function mount(courses,initial){
 const archive=await fetch('./fraser.json').then(r=>r.json());
 const {retrieved,readings}=archive;
 const stations=Object.keys(courses).filter(k=>courses[k].mode==='Automated station'&&joinSpring(courses[k],archive).length);
 const site=el('station'),a=el('a'),b=el('b'),slider=el('day');
 let seasons,chosen,markers=[];
 site.replaceChildren(...stations.map(k=>option(k,courses[k].name+' · '+k)));
 site.value=stations.includes(initial.get('station'))?initial.get('station'):stations.includes('1A03P')?'1A03P':stations[0];
 byId('edition').textContent=stations.length+' snow stations · Fraser River at Hope · March to July '+readings[0][0].slice(0,4)+'–'+readings.at(-1)[0].slice(0,4);
 el('source').textContent=readings[0][0].slice(0,4)+'–'+readings.at(-1)[0].slice(0,4)+' · downloaded '+retrieved;
 slider.max=labels.length-1;
 slider.value=labels.includes(initial.get('date'))?labels.indexOf(initial.get('date')):labels.indexOf('06-01');
 function pick(i){
  slider.value=i;
  el('date').textContent=short(i);
  slider.setAttribute('aria-valuetext',short(i));
  markers.forEach(fn=>fn(i));
  el('reading').replaceChildren(...chosen.map(s=>{
   const d=s.days[i];
   return element('p',s.year+' · '+fmt(d.snow)+(d.snow==null?'':' mm')+' snow water · '+fmt(d.flow)+(d.flow==null?'':' m³/s')+' flow'+(d.flag?' · '+d.flag:''));
  }));
  const url=new URL(location.href);
  url.search=new URLSearchParams({view:'river',station:site.value,a:a.value,b:b.value,date:labels[i]});
  history.replaceState(null,'',url);el('link').href=url;
 }
 function graph(){
  markers=['snow','flow'].map(key=>chart(el(key),chosen,key,pick));
  pick(+slider.value);
 }
 function describe(s){
  const {pack,river,gap}=peaks(s);
  const result=element('div');
  result.append(element('strong',s.year+' · '+s.shared+' of '+labels.length+' paired days'),
   element('p','Highest recorded snow water '+fmt(s.days[pack].snow)+' mm on '+short(pack)+'. Highest flow '+fmt(s.days[river].flow)+' m³/s on '+short(river)+'.'),
   element('p',s.shared<labels.length?'Incomplete season. Peaks may fall in a gap.':gap===0?'Both peaks fell on the same day.':'Flow peaked '+Math.abs(gap)+' day'+(Math.abs(gap)===1?'':'s')+(gap<0?' before':' after')+' the snow maximum.'));
  return result;
 }
 function redraw(){
  chosen=seasons.filter(s=>s.year===a.value||s.year===b.value).sort((s,t)=>s.year===a.value?-1:1);
  el('legend').replaceChildren(...chosen.map(s=>element('span',s.year)));
  el('summary').replaceChildren(...chosen.map(describe));
  el('table').replaceChildren(...chosen.flatMap(s=>s.days.map(d=>{
   const r=element('tr');r.append(...[d.date,fmt(d.snow),fmt(d.flow),d.flag||'—'].map(v=>element('td',v)));return r;
  })));
  graph();
 }
 function change(){
  seasons=joinSpring(courses[site.value],archive);
  const first=initial?.get('a')||a.value||'2023',second=initial?.get('b')??(b.value||'2012');
  for(const menu of [a,b]) menu.replaceChildren(...seasons.map(s=>option(s.year,s.year+' · '+s.shared+' days')));
  b.prepend(option('','One year'));
  if(seasons.some(s=>s.year===first))a.value=first;
  b.value=second===''?'':seasons.some(s=>s.year===second)?second:seasons.find(s=>s.year!==a.value)?.year||'';
  if(a.value===b.value)b.value='';
  initial=null;redraw();
 }
 site.onchange=change;a.onchange=b.onchange=()=>{if(a.value===b.value)b.value='';redraw();};
 slider.oninput=()=>pick(+slider.value);
 el('peak').onclick=()=>pick(peaks(chosen[0]).river);
 el('pack').onclick=()=>pick(peaks(chosen[0]).pack);
 el('download').onclick=()=>csvDownload('Fraser-'+site.value+'.csv',[['Date','BC station','Water equivalent mm','Gauge','Daily mean flow m3/s','ECCC flag'],...chosen.flatMap(s=>s.days.map(d=>[d.date,site.value,d.snow,archive.station,d.flow,d.flag]))]);
 change();
 new ResizeObserver(graph).observe(el('snow'));
}
