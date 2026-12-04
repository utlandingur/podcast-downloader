const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const dayMonth = (date: Date, now: Date) =>
  date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });

/** "Today, 09:12", "Yesterday", "25 Nov" or "25 Nov 2025". */
export const formatWhen = (date: Date, now = new Date()): string => {
  if (sameDay(date, now)) {
    const time = date.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `Today, ${time}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return 'Yesterday';
  return dayMonth(date, now);
};

/** "today", "yesterday" or "25 Nov", for a lowercase position mid-sentence. */
export const formatDay = (value: unknown, now = new Date()): string | null => {
  if (value === null || value === undefined) return null;
  const date = new Date(value as string | Date);
  if (!Number.isFinite(date.getTime())) return null;
  if (sameDay(date, now)) return 'today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return 'yesterday';
  return dayMonth(date, now);
};
