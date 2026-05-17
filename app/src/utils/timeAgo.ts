const UNITS: { label: string; seconds: number }[] = [
  { label: 'year', seconds: 60 * 60 * 24 * 365 },
  { label: 'month', seconds: 60 * 60 * 24 * 30 },
  { label: 'week', seconds: 60 * 60 * 24 * 7 },
  { label: 'day', seconds: 60 * 60 * 24 },
  { label: 'hour', seconds: 60 * 60 },
  { label: 'minute', seconds: 60 },
];

export const timeAgo = (iso: string | Date): string => {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

  if (seconds < 30) return 'just now';

  for (const unit of UNITS) {
    const value = Math.floor(seconds / unit.seconds);
    if (value >= 1) {
      return `${value} ${unit.label}${value === 1 ? '' : 's'} ago`;
    }
  }
  return `${seconds} seconds ago`;
};
