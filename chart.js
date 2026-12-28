import { Temporal } from '@js-temporal/polyfill';
import { z } from 'zod';
import { FIRST_YEAR, LAST_YEAR, resolveWallTime, trueSolarTime } from './solar.js';
import { dayHour, yearMonth } from './pillars.js';
import { samplesFor } from './samples.js';

export const year = z.number().int().min(FIRST_YEAR).max(LAST_YEAR);
export const birth = z.strictObject({
  birthDate: z.string().regex(/^\d{4}-\d\d-\d\d$/).describe('Local Gregorian date YYYY-MM-DD, 1930 through 2040'),
  birthTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().describe('Local HH:MM. Omit if unknown. Day changes at apparent solar midnight.'),
  timeZone: z.string().min(1).max(80).regex(/^[A-Za-z][A-Za-z0-9_+\-/]*$/).describe('IANA zone such as America/Chicago'),
  longitude: z.number().min(-180).max(180).describe('Degrees east, negative west')
});

export function calculate(input) {
  const { birthDate, birthTime, longitude, timeZone } = birth.parse(input);
  const date = Temporal.PlainDate.from(birthDate);
  if (!year.safeParse(date.year).success) throw new RangeError('Use years 1930 through 2040.');
  try {
    new Intl.DateTimeFormat('en', { timeZone });
  } catch {
    throw new RangeError('Invalid IANA time zone.');
  }
  const known = birthTime !== undefined;
  const times = known ? [resolveWallTime(birthDate, birthTime, input)] : samplesFor(date, input);
  const rows = new Map();
  for (const utc of times) {
    const solar = trueSolarTime(utc, longitude);
    const {year, month} = yearMonth(utc);
    const {day, hour} = dayHour(solar, known);
    rows.set([year.code, month.code, day.code].join('/'), {
      yearPillar: year.code, monthPillar: month.code, dayPillar: day.code,
      hourPillar: hour?.code ?? null,
      apparentSolarTime: known ? solar.toISOString().slice(0, -1) : null
    });
  }
  return {
    mode: known ? '4-pillar' : '3-pillar',
    dayBoundary: '00:00 apparent solar time',
    provisional: rows.size > 1,
    candidates: [...rows.values()]
  };
}
