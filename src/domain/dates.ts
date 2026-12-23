/** Tanggal kalender berupa teks "YYYY-MM-DD" tanpa zona waktu. */

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const toUtc = (day: string) => new Date(`${day}T00:00:00Z`);
const toText = (date: Date) => date.toISOString().slice(0, 10);

export function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = toUtc(text);
  return !Number.isNaN(date.getTime()) && toText(date) === text;
}

export function dayCount(start: string, end: string): number {
  return Math.round((toUtc(end).getTime() - toUtc(start).getTime()) / 86_400_000) + 1;
}

export function eachDay(start: string, end: string): string[] {
  return Array.from({ length: Math.max(0, dayCount(start, end)) }, (_, i) => {
    const date = toUtc(start);
    date.setUTCDate(date.getUTCDate() + i);
    return toText(date);
  });
}

const parts = (day: string) => {
  const date = toUtc(day);
  return { weekday: DAYS[date.getUTCDay()]!, date: date.getUTCDate(), month: MONTHS[date.getUTCMonth()]!, year: date.getUTCFullYear() };
};

export function formatDay(day: string): string {
  const p = parts(day);
  return `${p.weekday}, ${p.date} ${p.month}`;
}

export function formatShort(day: string): string {
  const p = parts(day);
  return `${p.date} ${p.month.slice(0, 3)}`;
}

export function formatRange(start: string, end: string): string {
  const a = parts(start);
  const b = parts(end);
  const last = `${formatShort(end)} ${b.year}`;
  if (start === end) return last;
  if (a.year !== b.year) return `${formatShort(start)} ${a.year} – ${last}`;
  if (a.month !== b.month) return `${formatShort(start)} – ${last}`;
  return `${a.date}–${last}`;
}

export type DayGroup<T> = { day: string; outside: boolean; items: T[] };

/** Semua hari dalam trip, ditambah hari di luar rentang bila masih ada kegiatannya. */
export function groupByDay<T extends { day: string; time: string | null }>(start: string, end: string, items: T[]): DayGroup<T>[] {
  const days = new Set([...eachDay(start, end), ...items.map((i) => i.day)]);
  return [...days].sort().map((day) => ({
    day,
    outside: day < start || day > end,
    items: items.filter((i) => i.day === day).sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99")),
  }));
}

export function tripPhase(start: string, end: string, today: string): string {
  if (today > end) return "Selesai";
  if (today >= start) return `Hari ke-${dayCount(start, today)} dari ${dayCount(start, end)}`;
  const left = dayCount(today, start) - 1;
  return left === 1 ? "Mulai besok" : `Mulai ${left} hari lagi`;
}
