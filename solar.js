import { Temporal } from '@js-temporal/polyfill';
import { CalendarGregorian } from 'astronomia/julian';
import { e } from 'astronomia/eqtime';
import { apparentVSOP87 } from 'astronomia/solar';
import { Planet } from 'astronomia/planetposition';
import earthData from 'astronomia/data/vsop87Dearth';
const earth = new Planet({ ...earthData, type: "D" });
const day = 86_400_000;
const degrees = Math.PI / 180;
export const FIRST_YEAR = 1930;
export const LAST_YEAR = 2040;
const termNames = [
    'Minor Cold (Xiaohan)', 'Major Cold (Dahan)', 'Start of Spring (Lichun)', 'Spring Showers (Yushui)',
    'Awakening of Insects (Jingzhe)', 'Spring Equinox (Chunfen)', 'Clear and Bright (Qingming)',
    'Grain Rain (Guyu)', 'Start of Summer (Lixia)', 'Grain Full (Xiaoman)', 'Grain in Ear (Mangzhong)',
    'Summer Solstice (Xiazhi)', 'Minor Heat (Xiaoshu)', 'Major Heat (Dashu)', 'Start of Autumn (Liqiu)',
    'End of Heat (Chushu)', 'White Dew (Bailu)', 'Autumn Equinox (Qiufen)', 'Cold Dew (Hanlu)',
    'Frost Descent (Shuangjiang)', 'Start of Winter (Lidong)', 'Minor Snow (Xiaoxue)',
    'Major Snow (Daxue)', 'Winter Solstice (Dongzhi)',
];
const instantJde = (utc) => new CalendarGregorian().fromDate(new Date(utc)).toJDE();
const mod = (n, divisor) => ((n % divisor) + divisor) % divisor;
const cache = new Map();
export function solarTerms(year) {
    if (!Number.isInteger(year) || year < FIRST_YEAR - 1 || year > LAST_YEAR + 1) {
        throw new RangeError('Solar-term year out of range.');
    }
    const existing = cache.get(year);
    if (existing)
        return existing;
    const terms = Object.freeze(termNames.map((name, index) => {
        const longitude = (285 + index * 15) % 360;
        const estimate = Date.UTC(year, 0, 5) + (365.2422 / 24) * index * day;
        let early = Math.round(estimate - 5 * day);
        let late = Math.round(estimate + 5 * day);
        while (late - early > 1) {
            const middle = Math.floor((early + late) / 2);
            const sun = apparentVSOP87(earth, instantJde(middle)).lon / degrees;
            if (mod(sun - longitude + 180, 360) < 180)
                early = middle;
            else
                late = middle;
        }
        return Object.freeze({ name, longitude, utc: late });
    }));
    cache.set(year, terms);
    return terms;
}
export function resolveWallTime(date, time, city) {
    if (!/^\d{2}:\d{2}$/.test(time))
        throw new RangeError('Enter a local birth time as HH:MM.');
    const wallTime = Temporal.PlainDateTime.from(`${date}T${time}`);
    try {
        return wallTime.toZonedDateTime(city.timeZone, { disambiguation: 'reject' }).epochMilliseconds;
    }
    catch {
        throw new RangeError('This birth time falls in a local clock change. Correct the time or omit it.');
    }
}
export function birthDateRange(date, city) {
    const start = date.toZonedDateTime(city.timeZone);
    if (!start.toPlainDate().equals(date))
        throw new RangeError('This civil date was skipped in the selected city.');
    return [start.epochMilliseconds, date.add({ days: 1 }).toZonedDateTime(city.timeZone).epochMilliseconds];
}
export function trueSolarTime(utc, longitude) {
    // An hour angle of 2π is one mean solar day.
    return new Date(utc + longitude / 360 * day + e(instantJde(utc), earth) / (2 * Math.PI) * day);
}
