export function tzOffsetMs(): number {
  const n = Number(process.env.APP_TIMEZONE_OFFSET_MINUTES);
  return (Number.isFinite(n) ? n : 420) * 60_000;
}

/** Awal hari ini menurut zona waktu aplikasi (default WIB). */
export function startOfToday(now = new Date()): Date {
  const local = new Date(now.getTime() + tzOffsetMs());
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - tzOffsetMs());
}

export function dayKey(d: Date): string {
  return new Date(d.getTime() + tzOffsetMs()).toISOString().slice(0, 10);
}

/** Daftar tanggal (YYYY-MM-DD) n hari terakhir, termasuk hari ini, urut naik. */
export function lastDays(n: number, now = new Date()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(dayKey(new Date(now.getTime() - i * 86_400_000)));
  return out;
}

export function startOfDayFromKey(key: string): Date {
  return new Date(new Date(`${key}T00:00:00.000Z`).getTime() - tzOffsetMs());
}

export function endOfDayFromKey(key: string): Date {
  return new Date(startOfDayFromKey(key).getTime() + 86_400_000 - 1);
}
