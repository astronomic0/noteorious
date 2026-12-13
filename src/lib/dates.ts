// Dates are kept as "YYYY-MM-DD" text in local time, so a due date never shifts with the time zone.

const pad = (n: number) => String(n).padStart(2, '0');

export const isoDate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** True for a real calendar date in "YYYY-MM-DD" form. */
export function isIso(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = fromIso(value);
  return isoDate(d) === value;
}

export const fromIso = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};

export function addDays(iso: string, days: number): string {
  const d = fromIso(iso);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/**
 * Reads a due date typed after ^: today, tomorrow, a weekday (the next one),
 * +3 (days from now), 2026-12-25, or 12/25 (the next 25 December). Empty if it is none of those.
 */
export function parseDue(word: string, now: Date = new Date()): string {
  const w = word.toLowerCase();
  const today = isoDate(now);
  if (w === 'today' || w === 'tod') return today;
  if (w === 'tomorrow' || w === 'tom') return addDays(today, 1);
  let m: RegExpExecArray | null;
  if ((m = /^\+(\d{1,3})d?$/.exec(w))) return addDays(today, Number(m[1]));
  const day = WEEKDAYS.findIndex((d) => w.length >= 3 && (w === d || (w.startsWith(d) && 'sunday monday tuesday wednesday thursday friday saturday'.includes(w))));
  if (day >= 0) {
    const ahead = ((day - now.getDay() + 7) % 7) || 7;
    return addDays(today, ahead);
  }
  if (isIso(w)) return w;
  if ((m = /^(\d{1,2})\/(\d{1,2})$/.exec(w))) {
    const month = Number(m[1]);
    const date = Number(m[2]);
    for (const year of [now.getFullYear(), now.getFullYear() + 1]) {
      const iso = `${year}-${pad(month)}-${pad(date)}`;
      if (isIso(iso) && iso >= today) return iso;
    }
  }
  return '';
}

export type DueState = 'overdue' | 'today' | 'soon' | 'later';

/** A short label for a due date and how urgent it is. */
export function describeDue(iso: string, now: Date = new Date()): { label: string; state: DueState } {
  const today = isoDate(now);
  const d = fromIso(iso);
  const short = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
  if (iso < today) return { label: `Overdue · ${short}`, state: 'overdue' };
  if (iso === today) return { label: 'Today', state: 'today' };
  if (iso === addDays(today, 1)) return { label: 'Tomorrow', state: 'soon' };
  if (iso <= addDays(today, 6)) return { label: d.toLocaleDateString(undefined, { weekday: 'short' }), state: 'soon' };
  return { label: short, state: 'later' };
}
