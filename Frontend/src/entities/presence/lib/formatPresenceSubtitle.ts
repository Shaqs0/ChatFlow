import type { TFunction } from 'i18next';
import type { PresenceState } from '../api/presenceApi';
import {
	MESSENGER_TIMEZONE,
	moscowCalendarDateKeyFromInstant,
	prevMoscowCalendarDayKey,
} from '@/shared/lib/messengerTime';

const LAST_SEEN_DISPLAY_OFFSET_MS = 3 * 60 * 60 * 1000;

export function formatPresenceSubtitle(
	presence: PresenceState | undefined,
	t: TFunction,
	lang: string,
): string | null {
	if (!presence) return null;
	if (presence.isOnline) return t('presence.online');

	const ls = presence.lastSeenAt;
	if (!ls) return t('presence.lastSeenLongAgo');

	const raw = new Date(ls);
	if (Number.isNaN(raw.getTime())) return t('presence.lastSeenLongAgo');

	const date = new Date(raw.getTime() + LAST_SEEN_DISPLAY_OFFSET_MS);

	const lastKey = moscowCalendarDateKeyFromInstant(date);
	const todayKey = moscowCalendarDateKeyFromInstant(new Date());
	const yesterdayKey = prevMoscowCalendarDayKey(todayKey);
	const isToday = lastKey === todayKey;
	const isYesterday = lastKey === yesterdayKey;

	const loc = lang === 'en' ? 'en-US' : 'ru-RU';
	const timeStr = new Intl.DateTimeFormat(loc, {
		timeZone: MESSENGER_TIMEZONE,
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	}).format(date);

	if (isToday) return t('presence.lastSeenToday', { time: timeStr });
	if (isYesterday) return t('presence.lastSeenYesterday', { time: timeStr });

	const dateStr = new Intl.DateTimeFormat(loc, {
		timeZone: MESSENGER_TIMEZONE,
		day: 'numeric',
		month: 'short',
	}).format(date);
	return t('presence.lastSeenDate', { date: dateStr, time: timeStr });
}
