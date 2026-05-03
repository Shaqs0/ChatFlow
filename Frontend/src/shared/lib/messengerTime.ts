
export const MESSENGER_TIMEZONE = 'Europe/Moscow';

export function messengerDateKey(isoTimestamp: string): string {
	const date = new Date(isoTimestamp);
	const parts = new Intl.DateTimeFormat('en-CA', {
		timeZone: MESSENGER_TIMEZONE,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).formatToParts(date);
	const y = parts.find((p) => p.type === 'year')?.value;
	const m = parts.find((p) => p.type === 'month')?.value;
	const d = parts.find((p) => p.type === 'day')?.value;
	return `${y}-${m}-${d}`;
}

export function formatMessengerTime(dateStr?: string): string {
	if (!dateStr) return '';
	const date = new Date(dateStr);
	if (Number.isNaN(date.getTime())) return '';
	return new Intl.DateTimeFormat('ru-RU', {
		timeZone: MESSENGER_TIMEZONE,
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	}).format(date);
}

export function formatMessengerDayDivider(dateKey: string, locale: string): string {
	const ref = new Date(`${dateKey}T12:00:00+03:00`);
	if (Number.isNaN(ref.getTime())) return dateKey;

	const loc = locale === 'en' ? 'en-US' : 'ru-RU';
	const nowYear = parseInt(
		new Intl.DateTimeFormat('en-US', { timeZone: MESSENGER_TIMEZONE, year: 'numeric' }).format(
			new Date(),
		),
		10,
	);
	const y = parseInt(dateKey.slice(0, 4), 10);
	const options: Intl.DateTimeFormatOptions = {
		day: 'numeric',
		month: 'long',
		timeZone: MESSENGER_TIMEZONE,
	};
	if (y !== nowYear) options.year = 'numeric';

	return ref.toLocaleDateString(loc, options);
}
