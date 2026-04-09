export function formatDate(dateStr: string): string {
	const date = new Date(dateStr);
	const currentYear = new Date().getFullYear();
	const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
	if (date.getFullYear() !== currentYear) {
		options.year = 'numeric';
	}
	return date.toLocaleDateString('ru-RU', options);
}
