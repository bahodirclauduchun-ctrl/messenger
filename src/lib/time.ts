import { format, isSameDay, isToday, isYesterday } from 'date-fns';
import { uz } from 'date-fns/locale';
import { t } from '../locales';

/** 24 soatlik format: "10:48" */
export const formatTime = (ts: number) => format(ts, 'HH:mm');

/** "12-dek" (boshqa yilda bo'lsa "12-dek 2025") */
export const formatShortDate = (ts: number) => {
  const sameYear = new Date(ts).getFullYear() === new Date().getFullYear();
  return format(ts, sameYear ? 'd-MMM' : 'd-MMM yyyy', { locale: uz }).toLowerCase().replace('.', '');
};

/** Chatlar ro'yxati uchun: bugun → "11:30", kecha → "Kecha", eskiroq → "12-dek" */
export const formatListTime = (ts: number) =>
  isToday(ts) ? formatTime(ts) : isYesterday(ts) ? t.time.yesterday : formatShortDate(ts);

/** Kun ajratuvchisi uchun yorliq */
export const formatDayLabel = (ts: number) =>
  isToday(ts) ? t.time.today : isYesterday(ts) ? t.time.yesterday : formatShortDate(ts);

export const sameDay = (a: number, b: number) => isSameDay(a, b);

/** 36 → "0:36" */
export const formatDuration = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};
