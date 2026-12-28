import {birthDateRange, solarTerms, trueSolarTime} from './solar.js';

export function samplesFor(date, city) {
  const [start, end] = birthDateRange(date, city);
  const longitude = city.longitude;
  const startYear = new Date(start).getUTCFullYear();
  const endYear = new Date(end - 1).getUTCFullYear();
  const samples = new Set([start, end - 1]);
  for (let year = startYear; year <= endYear; year += 1) {
    for (const term of solarTerms(year).filter((_, index) => index % 2 === 0)) {
      if (term.utc > start && term.utc < end) { samples.add(term.utc - 1); samples.add(term.utc); }
    }
  }
  // Apparent solar time is monotonic over a local civil day. Locate any solar midnights.
  const first = trueSolarTime(start, longitude).getTime();
  const last = trueSolarTime(end - 1, longitude).getTime();
  const dayMs = 86_400_000;
  for (let midnight = (Math.floor(first / dayMs) + 1) * dayMs; midnight <= last; midnight += dayMs) {
    let low = start;
    let high = end - 1;
    while (high - low > 1) {
      const middle = Math.floor((low + high) / 2);
      if (trueSolarTime(middle, longitude).getTime() < midnight) low = middle;
      else high = middle;
    }
    samples.add(low);
    samples.add(high);
  }
  return [...samples].sort((a,b) => a-b);
}
