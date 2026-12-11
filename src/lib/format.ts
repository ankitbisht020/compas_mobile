const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** ₹ with Indian digit grouping: 1,15,998. */
export function inr(amount: number) {
  const n = Math.round(Math.abs(amount)).toString();
  const last3 = n.slice(-3);
  const rest = n.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
  return `${amount < 0 ? '-' : ''}₹${grouped}`;
}

/** Parse a "YYYY-MM-DD" string as a local calendar date. */
export function parseDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
}

export function toISODate(date: Date) {
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** "18 Dec" */
export function dayMonth(date: Date) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "Fri 18 Dec" */
export function weekdayDayMonth(date: Date) {
  return `${DAYS[date.getDay()]} ${dayMonth(date)}`;
}

/** "18–21 Dec" or "30 Dec – 2 Jan" */
export function shortRange(start: Date, end: Date) {
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${MONTHS[end.getMonth()]}`;
  }
  return `${dayMonth(start)} – ${dayMonth(end)}`;
}

/** "Fri 18 – Mon 21 Dec" or "Wed 30 Dec – Sat 2 Jan" */
export function longRange(start: Date, end: Date) {
  if (start.getMonth() === end.getMonth()) {
    return `${DAYS[start.getDay()]} ${start.getDate()} – ${weekdayDayMonth(end)}`;
  }
  return `${weekdayDayMonth(start)} – ${weekdayDayMonth(end)}`;
}

/** "9 Dec" style label for a past payment date. */
export function formatIsoDay(iso: string) {
  return dayMonth(parseDate(iso));
}

/** "Nov 2026" from "YYYY-MM-DD" */
export function monthYear(iso: string) {
  const date = parseDate(iso);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

/** "98765 43210" */
export function formatPhone(digits: string) {
  const d = digits.replace(/\D/g, '').slice(0, 10);
  return d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d;
}

/** "+91 98XXX XX210" */
export function maskPhone(digits: string) {
  const d = digits.replace(/\D/g, '');
  if (d.length < 10) return `+91 ${d}`;
  return `+91 ${d.slice(0, 2)}XXX XX${d.slice(7)}`;
}

/** "14/03/1999" → "1999-03-14", or null if it isn't a real date. */
export function dobToIso(display: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(display.trim());
  if (!match) return null;
  const [, d, m, y] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  if (date.getDate() !== Number(d) || date.getMonth() !== Number(m) - 1) return null;
  return `${y}-${m}-${d}`;
}

/** Age in whole years from a birth date ("YYYY-MM-DD" or "DD/MM/YYYY"), or null if unparseable. */
export function ageFromDob(dob: string) {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(dob) ? dob : dobToIso(dob);
  if (!iso) return null;
  const birth = parseDate(iso);
  const today = startOfToday();
  let age = today.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}
