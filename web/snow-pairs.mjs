const dayNumber = date => Date.parse(date+"T00:00:00Z") / 86400000;

export function visits(course, period) {
  const unique = new Map();
  for (const [date, nominal, depth,, flag] of course.readings) {
    if (nominal === period && Number.isFinite(depth) && !flag?.trim())
      unique.set(date, {date, day: dayNumber(date), depth});
  }
  return [...unique.values()].sort((a,b) => a.day-b.day);
}

export function pairs(rows, site) {
  return rows.flatMap(row => {
    const other = site.days[row.day - site.start];
    return Number.isFinite(other) ? [{...row, other, gap: row.depth - other}] : [];
  });
}

export function rank(rows, sites) {
  const result = [];
  for (const [id,site] of Object.entries(sites)) {
    const matches = pairs(rows,site);
    if (matches.length) result.push({
      id, site, matches,
      distance: matches.reduce((sum,r) => sum + Math.abs(r.gap),0)/matches.length
    });
  }
  return result.sort((a,b) => a.distance - b.distance || b.matches.length - a.matches.length || a.id.localeCompare(b.id));
}
