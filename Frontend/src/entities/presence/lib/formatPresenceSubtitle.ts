import type { TFunction } from 'i18next';
import type { PresenceState } from '../api/presenceApi';

export function formatPresenceSubtitle(
	presence: PresenceState | undefined,
	t: TFunction,
	lang: string,
): string | null {
	if (!presence) return null;
	if (presence.isOnline) return t('presence.online');

	const ls = presence.lastSeenAt;
	if (!ls) return t('presence.lastSeenLongAgo');

	const date = new Date(ls);
	if (Number.isNaN(date.getTime())) return t('presence.lastSeenLongAgo');

	const now = new Date();
	const isToday = date.toDateString() === now.toDateString();
	const yesterday = new Date(now);
	yesterday.setDate(yesterday.getDate() - 1);
	const isYesterday = date.toDateString() === yesterday.toDateString();

	const locale = lang === 'en' ? 'en-US' : 'ru-RU';
	const timeStr = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

	if (isToday) return t('presence.lastSeenToday', { time: timeStr });
	if (isYesterday) return t('presence.lastSeenYesterday', { time: timeStr });

	const dateStr = date.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
	return t('presence.lastSeenDate', { date: dateStr, time: timeStr });
}
