import { solarTerms } from './solar.js';
export const stems = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'];
export const branches = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'];
export const mod = (n, divisor) => ((n % divisor) + divisor) % divisor;
function makePillar(stem, branch) {
    return { code: `${stems[stem]}-${branches[branch]}` };
}
export function solarMonth(year, month) {
    const yearStem = mod(year - 1984, 10);
    return makePillar(mod((yearStem % 5) * 2 + 2 + month, 10), mod(month + 2, 12));
}
export function yearMonth(utc) {
    const yearUTC = new Date(utc).getUTCFullYear();
    const terms = solarTerms(yearUTC);
    const year = yearUTC - Number(utc < terms[2].utc);
    let month = 10; // Before Minor Cold the previous cycle is still in the Rat month.
    for (let i = 0; i < 24; i += 2) {
        if (terms[i].utc > utc)
            break;
        month = mod(i / 2 - 1, 12);
    }
    return {
        year: makePillar(mod(year - 1984, 10), mod(year - 1984, 12)),
        month: solarMonth(year, month),
    };
}
export function dayHour(solar, known) {
    const midnight = Date.UTC(solar.getUTCFullYear(), solar.getUTCMonth(), solar.getUTCDate());
    // 2000-01-07 is a Jia-Zi day.
    const day = Math.round((midnight - Date.UTC(2000, 0, 7)) / 86400000);
    const dayStem = mod(day, 10);
    const hourBranch = Math.floor((solar.getUTCHours() + 1) / 2) % 12;
    return {
        day: makePillar(dayStem, mod(day, 12)),
        hour: known ? makePillar((dayStem % 5 * 2 + hourBranch) % 10, hourBranch) : null,
    };
}
