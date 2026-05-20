const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Короткая относительная подпись по-русски (без зависимости от date-fns). */
export function formatRelativeTimeRu(iso: string): string {
	const t = new Date(iso).getTime();
	if (!Number.isFinite(t)) return '—';
	const diff = Date.now() - t;
	const abs = Math.abs(diff);
	if (abs < MINUTE) return diff >= 0 ? 'только что' : 'скоро';
	const past = diff >= 0;
	const n = past ? diff : -diff;
	if (n < HOUR) {
		const m = Math.floor(n / MINUTE);
		return past ? `${m} мин. назад` : `через ${m} мин.`;
	}
	if (n < DAY) {
		const h = Math.floor(n / HOUR);
		return past ? `${h} ч. назад` : `через ${h} ч.`;
	}
	const d = Math.floor(n / DAY);
	return past ? `${d} дн. назад` : `через ${d} дн.`;
}

export function formatDateRu(iso: string): string {
	const d = new Date(iso);
	if (!Number.isFinite(d.getTime())) return '—';
	return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}
