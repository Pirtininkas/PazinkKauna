export function formatPoints(count) {
  const abs = Math.abs(count);
  const mod10 = abs % 10;
  const mod100 = abs % 100;

  if (mod100 >= 11 && mod100 <= 19) return `${count} taškų`;
  if (mod10 === 1) return `${count} taškas`;
  if (mod10 >= 2 && mod10 <= 9) return `${count} taškai`;
  return `${count} taškų`;
}

export function formatPlaces(count) {
  const abs = Math.abs(count);
  const mod10 = abs % 10;
  const mod100 = abs % 100;

  if (mod100 >= 11 && mod100 <= 19) return `${count} vietų`;
  if (mod10 === 1) return `${count} vieta`;
  if (mod10 >= 2 && mod10 <= 9) return `${count} vietos`;
  return `${count} vietų`;
}

export function pointsForDifficulty(difficulty) {
  switch (difficulty) {
    case 'Lengvas':
      return 10;
    case 'Vidutinis':
      return 25;
    case 'Sunkus':
      return 50;
    default:
      return 10;
  }
}

export function formatLtDateTime(iso) {
  if (!iso) return '—';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('lt-LT', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  } catch {
    return '—';
  }
}

export function getDaysUntilMonthEnd() {
  const now = new Date();
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const diffMs = endOfMonth.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function getCurrentMonthLabelLt() {
  return new Intl.DateTimeFormat('lt-LT', {
    year: 'numeric',
    month: 'long',
  }).format(new Date());
}
export function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}