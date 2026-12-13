// March through July contains the same 153 calendar labels in leap years.
export const labels=Array.from({length:153},(_,i)=>new Date(Date.UTC(2000,2,i+1)).toISOString().slice(5,10));

export function joinSpring(station,river){
 const snow=new Map(station.readings.filter(r=>!r[4]&&Number.isFinite(r[3])).map(r=>[r[0],r[3]]));
 const flow=new Map(river.readings);
 const years=[...new Set(river.readings.map(([date])=>date.slice(0,4)))].sort().reverse();
 return years.map(year=>{
  const days=labels.map(label=>{
   const date=year+'-'+label;
   return {date,snow:snow.get(date)??null,flow:flow.get(date)??null,flag:river.flags[date]??''};
  });
  return {year,days,shared:days.filter(d=>d.snow!==null&&d.flow!==null).length};
 }).filter(season=>season.shared);
}

export function peaks({days}) {
 const peak=key=>days.reduce((a,d,i)=>Number.isFinite(d[key])&&(a<0||d[key]>days[a][key])?i:a,-1);
 const pack=peak('snow'), river=peak('flow');
 return {pack,river,gap:pack<0||river<0?null:river-pack};
}
