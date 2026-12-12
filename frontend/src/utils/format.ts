/**
 * Display formatting shared across pages. A fixed locale keeps prices and
 * dates consistent for every visitor and in tests.
 */
const LOCALE = 'en-US';

const currencyFormatter = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'USD' });
const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const timeFormatter = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' });
const shortDateFormatter = new Intl.DateTimeFormat(LOCALE, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const monthFormatter = new Intl.DateTimeFormat(LOCALE, { month: 'short' });

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

/** e.g. "Fri, Dec 18, 2026 · 7:30 PM" */
export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date)}`;
}

/** e.g. "Dec 18, 2026" */
export function formatShortDate(iso: string): string {
  return shortDateFormatter.format(new Date(iso));
}

/** Parts for a calendar-style date tile, e.g. { month: "Dec", day: "18" }. */
export function dateParts(iso: string): { month: string; day: string } {
  const date = new Date(iso);
  return { month: monthFormatter.format(date), day: String(date.getDate()) };
}

export function isPast(iso: string): boolean {
  return new Date(iso).getTime() <= Date.now();
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
