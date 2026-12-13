import {byId as el,element,option,csvDownload} from "./shared.mjs";
import {rank,visits} from "./snow-pairs.mjs";

const shortDate = key => new Intl.DateTimeFormat("en-CA",{month:"long",day:"numeric",timeZone:"UTC"}).format(new Date("2000-"+key));
const fmt = x => Number(x.toFixed(2)).toLocaleString("en-CA");
const height = site => site.elevation ? " · "+site.elevation+" m" : "";
const byName = (a,b) => a[1].name.localeCompare(b[1].name,"en");

export async function mount(courses, query) {
  const cached = await fetch("./alps.json.gz");
  if (!cached.ok) throw Error("Swiss study plots unavailable");
  const bytes = new Uint8Array(await cached.arrayBuffer());
  const body = bytes[0]===31 && bytes[1]===139 ? new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")) : bytes;
  const {sites,latest,retrieved} = await new Response(body).json();
  const bc=el("bc"), season=el("season-date"), swiss=el("swiss"), date=el("pair-date");
  const list=Object.entries(courses).filter(([,s])=>s.mode==="Manual survey" &&
    s.readings.some(r=>Number.isFinite(r[2])&&!r[4]?.trim())).sort(byName);
  bc.replaceChildren(...list.map(([id,s])=>option(id,s.name+height(s)+" · "+id)));
  const pick=(input,wanted,fallback)=> {
    const keys = Array.from(input.options, entry=>entry.value);
    input.value=keys.includes(wanted)?wanted:keys.includes(fallback)?fallback:keys[0];
  };
  pick(bc,query.get("bc"),"3A01");
  let rows=[],ranking=[],idx=0;
  function periods() {
    const current = season.value || query.get("period");
    const periods = [...new Set(courses[bc.value].readings.filter(r=>Number.isFinite(r[2])&&!r[4]?.trim()).map(r=>r[1]))].sort();
    season.replaceChildren(...periods.map(k=>option(k,shortDate(k))));
    pick(season,current,"04-01");
    match();
  }
  function match() {
    const previous = swiss.value || query.get("swiss") || "2EN0";
    const available=visits(courses[bc.value],season.value);
    ranking=rank(available,sites);
    el("pair-unavailable").hidden=ranking.length>0;
    el("pair-results").hidden=!ranking.length;
    swiss.disabled=!ranking.length;
    el("nearest").disabled=!ranking.some(x=>x.matches.length>=10);
    el("coverage").textContent=ranking.length+" of "+Object.keys(sites).length+" Swiss plots share at least one of "+available.length+" unflagged survey dates. Swiss records through "+latest+" · retrieved "+retrieved+".";
    const choices=Object.entries(sites).filter(([id])=>ranking.some(x=>x.id===id)).sort(byName);
    swiss.replaceChildren(...choices.map(([id,s])=>option(id,s.name+height(s)+" · "+ranking.find(x=>x.id===id).matches.length+" dates")));
    if(!ranking.length)return;
    pick(swiss,previous,ranking.find(x=>x.matches.length>=10)?.id||ranking[0].id);
    display();
  }
  function display() {
    const {site,matches,distance}=ranking.find(x=>x.id===swiss.value);
    const a=courses[bc.value];
    rows=matches;
    const closest=ranking.find(x=>x.matches.length>=10);
    el("near-note").textContent=closest
      ? "Smallest average difference among plots with at least 10 matches · "+closest.site.name+" ("+fmt(closest.distance)+" cm over "+closest.matches.length+" dates). Each plot can cover different years."
      : "No plot has 10 matching dates. You can still explore individual measurements.";
    el("pair-title").textContent=a.name+" and "+site.name;
    el("pair-description").textContent="Snow depth in centimetres · "+rows.length+" shared visits · "+fmt(distance)+" cm average absolute difference";
    el("bc-key").textContent=a.name+" (B.C.)";
    el("ch-key").textContent=site.name+" (Switzerland)";
    const old=date.value||query.get("at");
    date.replaceChildren(...rows.map(r=>option(r.date)).reverse());
    pick(date,old,rows.at(-1).date);
    el("pair-data").replaceChildren(...[...rows].reverse().map(r=>{
      const tr=element("tr");
      for(const item of [r.date,r.depth,r.other,fmt(r.gap)]) tr.append(element("td",item));
      return tr;
    }));
    const ceiling=Math.max(1,...rows.flatMap(r=>[r.depth,r.other]));
    const chart=el("pair-plot");
    chart.replaceChildren(...rows.map((r,i)=>{
      const bar=element("button");
      const msg=r.date+" · "+a.name+" "+r.depth+" cm · "+site.name+" "+r.other+" cm";
      bar.title=msg;
      bar.setAttribute("aria-label",msg);
      for(const depth of [r.depth,r.other]) {
        const span=element("span");
        span.style.height=(depth/ceiling*100)+"%";
        bar.append(span);
      }
      bar.onclick=()=>{date.value=r.date;inspect()};
      return bar;
    }));
    el("extent").textContent=rows[0].date+" to "+rows.at(-1).date+" · Each pair shows one visit. Gaps between visits vary. Highest depth "+Math.max(...rows.flatMap(r=>[r.depth,r.other]))+" cm.";
    el("pair-download").onclick=()=>csvDownload("snow-"+bc.value+"-"+swiss.value+".csv",[
      ["Visit date","BC station","BC name","BC snow depth cm","SLF plot","Swiss name","SLF snow depth cm","BC minus Swiss cm","Source"],
      ...rows.map(r=>[r.date,bc.value,a.name,r.depth,swiss.value,site.name,r.other,Number(r.gap.toFixed(4)),"Province of BC and WSL Institute for Snow and Avalanche Research SLF https://www.slf.ch CC BY 4.0"])
    ]);
    inspect();
  }
  function inspect() {
    idx=rows.findIndex(r=>r.date===date.value);
    const {depth,other,gap}=rows[idx];
    el("reading").textContent=courses[bc.value].name+" measured "+depth+" cm and "+sites[swiss.value].name+" measured "+other+" cm. "+
      (gap===0?"The depths matched.":"Snow was "+fmt(Math.abs(gap))+" cm deeper at "+(gap>0?courses[bc.value]:sites[swiss.value]).name+".");
    el("earlier").disabled=idx===0;
    el("later").disabled=idx===rows.length-1;
    Array.from(el("pair-plot").children,(b,i)=>b.setAttribute("aria-pressed",i===idx));
    const link=new URL(location.href);
    link.search=new URLSearchParams({view:"alps",bc:bc.value,period:season.value,swiss:swiss.value,at:date.value});
    el("pair-link").href=link.href;
    history.replaceState(null,"",link);
  }
  bc.onchange=periods;
  season.onchange=match;
  swiss.onchange=display;
  date.onchange=inspect;
  el("nearest").onclick=()=>{swiss.value=ranking.find(x=>x.matches.length>=10).id;display()};
  el("earlier").onclick=()=>{date.value=rows[idx-1].date;inspect()};
  el("later").onclick=()=>{date.value=rows[idx+1].date;inspect()};
  periods();
}
