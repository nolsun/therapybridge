// Working-time arithmetic for the reply countdown, in Türkiye time (UTC+3, no DST since 2016).
// Weekends and official holidays do not count; on half-day holidays (arife, 28 Ekim) only
// the morning, until 13:00, counts. Update RELIGIOUS each year from the Diyanet calendar.

const TR_OFFSET = 3 * 3600e3;
const DAY = 24 * 3600e3;

// fixed national holidays (month-day); 28 Ekim is a half day
const FIXED = {'01-01': 'full', '04-23': 'full', '05-01': 'full', '05-19': 'full',
  '07-15': 'full', '08-30': 'full', '10-28': 'half', '10-29': 'full'};
// religious holidays: arife (eve) is a half day, then the bayram days
const RELIGIOUS = {
  // 2026: Ramazan Bayramı 20-22 Mart, Kurban Bayramı 27-30 Mayıs
  '2026-03-19': 'half', '2026-03-20': 'full', '2026-03-21': 'full', '2026-03-22': 'full',
  '2026-05-26': 'half', '2026-05-27': 'full', '2026-05-28': 'full', '2026-05-29': 'full', '2026-05-30': 'full',
  // 2027: Ramazan Bayramı 9-11 Mart, Kurban Bayramı 16-19 Mayıs
  '2027-03-08': 'half', '2027-03-09': 'full', '2027-03-10': 'full', '2027-03-11': 'full',
  '2027-05-15': 'half', '2027-05-16': 'full', '2027-05-17': 'full', '2027-05-18': 'full', '2027-05-19': 'full',
};

// how much of a Türkiye-local day is working time: 'full' day, 'half' (until 13:00) or 'none'
function dayKind(localMs) {
  const d = new Date(localMs);
  const ymd = d.toISOString().slice(0, 10), md = ymd.slice(5);
  const weekday = d.getUTCDay();
  if (weekday === 0 || weekday === 6) return 'none';
  const holiday = RELIGIOUS[ymd] || FIXED[md];
  if (holiday === 'full') return 'none';
  if (holiday === 'half') return 'half';
  return 'full';
}

/** The moment `hours` of working time after `start` (a Date), skipping non-working time. */
export function addWorkingHours(start, hours) {
  let local = start.getTime() + TR_OFFSET, left = hours * 3600e3;
  for (let guard = 0; left > 0 && guard < 400; guard++) {
    const midnight = Math.floor(local / DAY) * DAY, kind = dayKind(midnight);
    const end = kind === 'full' ? midnight + DAY : kind === 'half' ? midnight + 13 * 3600e3 : midnight;
    if (local < end) { const take = Math.min(end - local, left); local += take; left -= take; }
    if (left > 0) local = midnight + DAY;               // rest of this day does not count
  }
  return new Date(local - TR_OFFSET);
}
