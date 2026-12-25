import {byId as el, element, option, loadData,csvDownload} from "./shared.mjs";
import {mountMelt} from './melt.mjs';
import {comparison} from "./model.mjs";
import {renderSeason,renderPeriodHistory} from "./season.mjs";
let courses,visible=[];
let initial=new URLSearchParams(location.search);
function pLabel(key) {
  return new Intl.DateTimeFormat("en-CA",{month:"short",day:"numeric",timeZone:"UTC"}).format(new Date("2000-"+key+"T12:00:00Z"));
}
function value(v,unit=""){return v==null?"No reading":v.toLocaleString("en-CA",{maximumFractionDigits:1})+unit;}
function stat(label,v){const p=element("p");p.append(element("strong",v),element("span",label));return p;}
function course(){return courses[el("station").value];}
function showStations() {
  const pool=Object.entries(courses).filter(([,s])=>s.mode===el("mode").value).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  el("station").replaceChildren(...pool.map(([key,s])=>option(key,s.name+" · "+key)));
  const preferred=initial?.get("station");
  el("station").value=pool.some(([key])=>key===preferred)?preferred:el("mode").value==="Manual survey"?"3A01":"1A03P";
  showPeriods();
}
function showPeriods(){
  const rows=course().readings, current=el("period").value;
  const periods=[...new Set(rows.map(r=>r[1]))].sort();
  el("period").replaceChildren(...periods.map(key=>option(key,pLabel(key))));
  el("period").value=course().mode==="Automated station"?rows[rows.length-1][1]:(periods.includes(current)?current:periods.includes("04-01")?"04-01":periods[0]);
  if(periods.includes(initial?.get("period")))el("period").value=initial.get("period");
  showYears();
}
function showYears(){
  const previous=initial?.get("year")??el("year").value;
  const {years}=comparison(course().readings,el("period").value,9999,3);
  el("year").replaceChildren(...years.map(y=>option(String(y))));
  if(years.includes(Number(previous)))el("year").value=previous;
  render();
}
function yearControls() {
  const select=el("year");
  const current=select.selectedIndex;
  const available=select.options;
  // The published years are newest first and may have gaps.
  for(const [id,target] of [["older",current+1],["newer",current-1],["recent",0]]) {
    const button=el(id);
    const year=available[target]?.value;
    button.disabled=!year || current===target;
    button.title=year ? "Show "+year : "No further observations";
    button.onclick=button.disabled ? null : ()=>{
      select.selectedIndex=target;
      render();
    };
  }
}
function render(){
  yearControls();
  const station=course(),period=el("period").value,year=Number(el("year").value),idx=Number(el("metric").value);
  const {rows,selected,reference,n}=comparison(station.readings,period,year,idx);
  visible=[...rows].sort((a,b)=>b[0].localeCompare(a[0]));
  const unit=idx===3?" mm":" cm";
  el("scope").textContent=station.mode==="Manual survey"?
    "Official "+pLabel(period)+" survey period. Actual visit dates can vary. Flagged readings remain in the table and are excluded from the historical median.":
    "Readings at 16:00 UTC on "+pLabel(period)+". Snow depth is available from the current hourly file. The historical automated archive supplies water equivalent.";
  el("stats").replaceChildren(stat("Snow depth · "+selected[0],value(selected[2]," cm")),stat("Water equivalent · "+selected[0],value(selected[3]," mm")),
    stat("Earlier same-period median · "+n+" years",value(reference,unit)));
  // Show relative lengths only for measurements in the same unit.
  const figures=el("stats").children;
  const active=figures[idx-2], earlier=figures[2];
  active.className="measured";
  if(Number.isFinite(selected[idx]) && Number.isFinite(reference)){
    const scale=Math.max(selected[idx],reference,1);
    for(const [item,num] of [[active,selected[idx]],[earlier,reference]]){
      const track=element("i");
      track.setAttribute("aria-hidden","true");
      track.style.setProperty("--length",(100*num/scale)+"%");
      item.append(track);
    }
  }
  renderSeason(station,period,year,idx);
  const link=new URL(location.href);
  link.hash="#winters";
  link.search=new URLSearchParams({station:el("station").value,period,year,metric:idx});
  el("share").href=link.href;
  renderPeriodHistory(visible,selected,idx,unit);
  el("summary").textContent=visible.length+" entries for "+station.name+" · "+pLabel(period)+(station.elevation?" · "+station.elevation+" m elevation":"");
  el("rows").replaceChildren(...visible.map(r=>{const tr=element("tr");tr.dataset.selected=String(r===selected);for(const x of [r[0],value(r[2]),value(r[3]),r[4]||"—"])tr.append(element("td",x));return tr;}));
}
const alpine = initial.get("view")==="alps";
const river=initial.get("view")==="river";
el(river?"river-tab":alpine?"abroad":"here").setAttribute("aria-current","page");
if(river){
  for(const section of document.querySelectorAll("main>.panel")) section.hidden=section.id!=="river";
  document.querySelector(".hero p").textContent="Track snowpack and Fraser River flow for one or two springs.";
} else if(alpine) {
  for(const section of document.querySelectorAll("main>.panel")) section.hidden=section.id!=="alpine";
  document.querySelector(".hero p").textContent="Compare snow depths in B.C. and the Swiss Alps on the same day.";
}
// Keep the publication dates and hub examples near the selected observations.
const landmark=river ? el("river-summary") : alpine ? el("pair-results") : document.querySelector("#winters .hint + .hint");
landmark.after(el("notes"));
try{
 const [status,records]=await loadData();courses=records;
 el("edition").textContent=status.manual+" manual courses · "+status.automated+" automated stations · latest observation "+status.latest+" · retrieved "+status.retrieved;
 el("mode").onchange=()=>{el("year").replaceChildren();el("period").replaceChildren();showStations()};
 el("station").onchange=showPeriods;el("period").onchange=showYears;el("year").onchange=render;el("metric").onchange=render;
 el("download").onclick=()=>csvDownload("snowcourses-"+el("station").value+"-"+el("period").value+".csv",[["Station","Date","Nominal period","Snow depth cm","Water equivalent mm","Survey flag"],...visible.map(r=>[el("station").value,...r])]);
 if (river) {
   try {await (await import("./river.mjs")).mount(courses,initial)}
   catch {el("river-reading").textContent="The Fraser flow archive could not load. Reload or choose B.C. winters."}
 } else if (alpine) {
   try { await (await import("./alps.mjs")).mount(courses,initial) }
   catch { el("coverage").textContent="The Swiss archive could not load. Try again or choose B.C. winters." }
 } else {
 const linked=Object.hasOwn(courses,initial.get("station")) && courses[initial.get("station")];
 if(linked)el("mode").value=linked.mode;
 if(["2","3"].includes(initial.get("metric")))el("metric").value=initial.get("metric");
 showStations();
 if (!linked || initial.has("melt")) mountMelt(courses,initial,status);
 if (location.hash==="#winters") el("winters").scrollIntoView();
 initial=null;
 let lastWidth=0;
 new ResizeObserver(([entry])=>{const width=entry.contentRect.width;if(width!==lastWidth){lastWidth=width;render();}}).observe(el("season-plot"));
 }
}catch{el("edition").textContent="Unable to load the published observations. Try reloading or use the provincial source below.";}
