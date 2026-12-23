export const FREQUENCIES = ["every_6h", "every_12h", "daily", "weekly", "monthly"] as const;
export type Frequency = (typeof FREQUENCIES)[number];
export type Schedule = { frequency: Frequency; runHour: number; runMinute: number; weekday: number; monthDay: number };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Vietnam is UTC+7 all year. */
const VN_OFFSET = 7 * HOUR;

/** The first scheduled moment strictly after `now`. Times are Vietnam time whatever zone the server uses. */
export function nextRunAt(s: Schedule, now: Date): Date {
  const local = now.getTime() + VN_OFFSET;
  const midnight = Math.floor(local / DAY) * DAY;
  const step = s.frequency === "every_6h" ? 6 : s.frequency === "every_12h" ? 12 : 24;
  for (let day = midnight; ; day += DAY) {
    const date = new Date(day);
    if (s.frequency === "weekly" && (date.getUTCDay() || 7) !== s.weekday) continue;
    if (s.frequency === "monthly" && date.getUTCDate() !== s.monthDay) continue;
    for (let hour = s.runHour % step; hour < 24; hour += step) {
      const at = day + hour * HOUR + s.runMinute * 60_000;
      if (at > local) return new Date(at - VN_OFFSET);
    }
  }
}
