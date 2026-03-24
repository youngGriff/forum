export const getPayloadString = (payload: Record<string, unknown>, key: string) => {
  const value = payload[key];
  return typeof value === 'string' ? value : null;
};

export const getRelativeTime = (value: string) => {
  const date = new Date(value);
  const diffMs = date.getTime() - Date.now();
  const absMinutes = Math.round(Math.abs(diffMs) / (1000 * 60));
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  if (absMinutes < 60) {
    return rtf.format(Math.round(diffMs / (1000 * 60)), 'minute');
  }

  const absHours = Math.round(absMinutes / 60);
  if (absHours < 24) {
    return rtf.format(Math.round(diffMs / (1000 * 60 * 60)), 'hour');
  }

  const absDays = Math.round(absHours / 24);
  if (absDays < 7) {
    return rtf.format(Math.round(diffMs / (1000 * 60 * 60 * 24)), 'day');
  }

  return date.toLocaleDateString();
};

export const getTimeMeta = (createdAt: string, extras: string[] = []) => {
  const exactTime = new Date(createdAt).toLocaleString();
  return [getRelativeTime(createdAt), exactTime, ...extras].join(' · ');
};

export const getGroupLabel = (value: string) => {
  const date = new Date(value);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfThatDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
  const diffDays = Math.round((startOfToday - startOfThatDay) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Today';
  }
  if (diffDays === 1) {
    return 'Yesterday';
  }
  return date.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
};

export const buildThreadLink = (threadId: string | null, postId?: string | null) => {
  if (!threadId) {
    return null;
  }

  return postId ? `/t/${threadId}#post-${postId}` : `/t/${threadId}`;
};
