import type { Message } from '@/entities/message/types/message.types';

/** Разница по времени меньше порога — считаем created/updated эквивалентом (шум бэка). */
const EDIT_TIME_EPSILON_MS = 2000;

/** Показывать ли метку «отредактировано»: только тип Updated или явно изменённое время. */
export function messageShowsEditedLabel(
	message: Pick<Message, 'messageType' | 'created' | 'updated'>,
): boolean {
	if (message.messageType === 'Updated') return true;
	const c = message.created;
	const u = message.updated;
	if (!u || !c) return false;
	if (u === c) return false;
	const ct = Date.parse(c);
	const ut = Date.parse(u);
	if (Number.isNaN(ct) || Number.isNaN(ut)) return false;
	return ut - ct > EDIT_TIME_EPSILON_MS;
}
