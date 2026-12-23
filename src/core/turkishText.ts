/**
 * Türkçe duyarlı metin normalizasyonu ve tarih biçimlendirme yardımcıları.
 * "İ/i" ve "I/ı" dönüşümlerinde tarayıcı varsayılanı yerine 'tr-TR' yerel ayarı kullanılır.
 */
export function normalizeTr(value: string): string {
  return value.toLocaleLowerCase('tr-TR').trim();
}

export function matchesQueryTr(haystack: string, query: string): boolean {
  const needle = normalizeTr(query);
  if (!needle) {
    return true;
  }
  return normalizeTr(haystack).includes(needle);
}

const shortDateFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const fullTodayFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  weekday: 'long',
});

export function formatShortDateTr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return shortDateFormatter.format(date).replace(' ', ' ').replace(',', ' ·');
}

export function formatFullTodayTr(date: Date = new Date()): string {
  return fullTodayFormatter.format(date);
}
