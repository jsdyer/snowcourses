import {byId as el, element, option} from './shared.mjs';
import {surveyYear} from './model.mjs';
import {featuredMelt, meltLink, openMelt, optionsFor, recordLink, waterComparison} from './melt-model.mjs';

const number = n => n.toLocaleString('en-CA', {maximumFractionDigits: 2});
const short = new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const day = iso => short.format(new Date(iso+'T12:00:00Z'));
const period = mmdd => day('2000-'+mmdd).replace(/,? 2000$/, '');

export function mountMelt(courses, params, status) {
  const all = optionsFor(courses);
  const requested = params.get('melt');
  let pair = openMelt(all, requested);
  if (!pair) return;
  const exact = el('melt-same');
  exact.checked = pair.sameDay && params.get('same') === '1';
  let water = Boolean(requested) && params.get('step') !== 'snow';
  const site = el('melt-site'), dates = el('melt-pair');
  let groups, rows;

  function render() {
    const {site:id,period:p,cm,a,b,gap} = pair;
    const name = courses[id].name;
    const {greater, densities, levels} = waterComparison(pair);
    el('melt-location').textContent = name + ' · B.C.';
    el('melt-opening').textContent = 'Crews measured '+number(cm)+' cm of snow on both visits. How much water did a square metre of that snow hold?';
    el('melt-snow').setAttribute('aria-pressed',String(!water));
    el('melt-water').setAttribute('aria-pressed',String(water));
    el('melt').dataset.stage = water ? 'water' : 'snow';
    for (const [i,letter] of ['a','b'].entries()) {
      const row = i === 0 ? a : b;
      const [iso,,,mm] = row;
      el('melt-day-'+letter).textContent = day(iso);
      el('melt-value-'+letter).textContent = water ? number(mm)+' L' : number(cm)+' cm';
      el('melt-fill-'+letter).style.height = (water ? levels[i] : 100) + '%';
      const link = element('a','See this winter');
      link.href = recordLink(id,row);
      link.setAttribute('aria-label','See the winter of the '+day(iso)+' survey');
      el('melt-'+letter).replaceChildren(day(iso)+' · '+number(cm)+' cm of snow · '+number(mm)+' mm of water · about '+number(Math.round(densities[i]))+' kg/m³. ', link);
    }
    el('melt-caption').textContent = water
      ? 'Water from 1 m² of snow · full height = '+number(cm)+' cm'
      : 'Two patches of snow · 1 m² each';
    const year = greater && (a[0].slice(0,4) === b[0].slice(0,4) ? day(greater[0]) : greater[0].slice(0,4));
    el('melt-answer').textContent = water
      ? gap === 0 ? 'An exact match for water, too.' : 'The '+year+' snow held '+number(gap)+' more '+(gap===1?'litre':'litres')+' per square metre.'
      : 'Which visit would fill more buckets?';
    el('melt-why').textContent = water
      ? (gap === 0 ? 'Both surveys recorded the same average density.' :
        'Imagine two full buckets. The denser snow weighs more because less of the bucket is filled with air.')
      : 'Select “Melt both” to find out. Watch how far each level falls.';
    el('melt-federal').hidden = pair.id !== featuredMelt || cm !== 315 || a[3] !== 643 || b[3] !== 1273;
    el('melt-share').href = meltLink(pair,water,exact.checked);
    el('melt-coverage').textContent = name+' ('+id+') · '+period(p)+' survey period. The listed dates are the days crews visited.';
    el('melt-count').textContent = number(rows.length)+' '+(rows.length === 1?'pair':'pairs')+' here with these settings. '+number(groups.length)+' B.C. courses to try. Records retrieved '+status.retrieved+' UTC.';
  }
  function setSite(id) {
    const selected = groups.find(group => group.site === id) ?? groups[0];
    site.value = selected.site;
    rows = selected.pairs;
    const labels = rows.map(r => surveyYear(r.a)+' / '+surveyYear(r.b)+' · '+number(r.cm)+' cm');
    dates.replaceChildren(...rows.map((r,i) => option(r.id,labels[i] +
      (labels.indexOf(labels[i])===labels.lastIndexOf(labels[i]) ? '' : ' · '+period(r.period)))));
    pair = rows.find(r => r.id === pair.id) ?? rows[0];
    dates.value = pair.id;
    render();
  }
  function setFilter() {
    groups = exact.checked ? all.map(item=>({...item,pairs:item.pairs.filter(r=>r.sameDay)})).filter(item=>item.pairs.length) : all;
    site.replaceChildren(...groups.map(r => option(r.site,r.name+' · '+r.site)));
    setSite(pair.site);
  }
  const warning = el('melt-warning');
  site.onchange = () => {warning.hidden=true;setSite(site.value);};
  dates.onchange = () => {
    warning.hidden=true;
    pair = rows.find(r=>r.id === dates.value);
    render();
  };
  exact.disabled = !all.some(item=>item.pairs.some(p=>p.sameDay));
  exact.onchange = () => {
    const before = pair;
    setFilter();
    warning.hidden = before.site === pair.site;
    warning.textContent = courses[before.site].name+' has no pairs on the same calendar day. Showing '+courses[pair.site].name+' instead.';
  };
  el('melt-water').onclick = () => {water=true;render();};
  el('melt-snow').onclick = () => {water=false;render();};
  setFilter();
  if (requested && requested !== pair.id) {
    warning.hidden = false;
    warning.textContent = 'That pair is unavailable in this edition. Showing '+courses[pair.site].name+' instead.';
  }
  el('melt').hidden = false;
  if (location.hash === '#melt') el('melt').scrollIntoView();
}
