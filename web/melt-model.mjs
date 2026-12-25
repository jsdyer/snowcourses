import {surveyYear} from './model.mjs';

export const featuredMelt = '3A01.1952-01-25.1972-01-31';

// Compare *published* readings, without rounding the inputs or estimating missing values.
// Require a unique entry for the winter and period so links open those exact records.
export function matches(site, course) {
  if (course.mode !== 'Manual survey') return [];
  const visits = new Map(), groups = new Map(), pairs = [];
  for (const row of course.readings) {
    const key = row[1] + ':' + surveyYear(row);
    visits.set(key, visits.has(key) ? null : row);
  }
  for (const visit of visits.values()) {
    if (!visit) continue;
    const [, period, cm, mm, flag] = visit;
    if (flag || !Number.isFinite(cm) || !Number.isFinite(mm) ||
        cm <= 0 || mm <= 0) continue;
    // Use the 50–600 kg/m³ screen ECCC applies to its gridded historical product.
    // This local display filter does not remove surveys from the full archive.
    const density = 100 * mm / cm;
    if (density < 50 || density > 600) continue;
    const key = period + ':' + cm;
    if (!groups.has(key)) groups.set(key, []);
    const others = groups.get(key);
    for (const other of others) {
      const [a,b] = visit[0] < other[0] ? [visit,other] : [other,visit];
      if (a[0] === b[0]) continue;
      pairs.push({id:[site,a[0],b[0]].join('.'),site,period,cm,a,b,
        sameDay:a[0].slice(5) === b[0].slice(5), gap:Math.abs(a[3]-b[3])});
    }
    others.push(visit);
  }
  return pairs.sort((a,b) => b.gap - a.gap || a.id.localeCompare(b.id));
}

export function optionsFor(courses) {
  return Object.entries(courses).map(([site,course]) =>
    ({site,name:course.name,pairs:matches(site,course)}))
    .filter(item => item.pairs.length)
    .sort((a,b) => a.name.localeCompare(b.name,'en-CA') || a.site.localeCompare(b.site));
}

export function openMelt(options, id) {
  for (const requested of [id,featuredMelt]) {
    const course = options.find(item => item.pairs.some(pair => pair.id === requested));
    if (course) return course.pairs.find(pair => pair.id === requested);
  }
  return options[0]?.pairs[0];
}

export function recordLink(site, row) {
  return '?' + new URLSearchParams({station:site,period:row[1],year:surveyYear(row),metric:3}) + '#winters';
}

export function meltLink(pair, isWater, sameDay) {
  const params = new URLSearchParams({melt:pair.id});
  if (!isWater) params.set('step','snow');
  if (sameDay) params.set('same','1');
  return '?' + params + '#melt';
}

export function waterComparison(pair) {
  const mmA = pair.a[3], mmB = pair.b[3];
  return {
    greater: mmA === mmB ? null : mmA > mmB ? pair.a : pair.b,
    densities: [mmA,mmB].map(mm => mm*100 / pair.cm),
    levels: [mmA,mmB].map(mm => 100 * mm / (pair.cm * 10))
  };
}
