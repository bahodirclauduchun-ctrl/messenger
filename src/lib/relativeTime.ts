import { t } from '../locales';

export const relativeTime = (ts: number) => {
  const diff = Math.max(0, Date.now() - ts);
  const min = Math.floor(diff / 60_000);
  if (min < 1) return t.time.justNow;
  if (min < 60) return t.time.minutesAgo(min);
  return t.time.hoursAgo(Math.floor(min / 60));
};
