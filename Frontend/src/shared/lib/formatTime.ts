export function formatTime(dateStr?: string): string {
	if (!dateStr) return '';
	const date = new Date(dateStr);
	return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}
