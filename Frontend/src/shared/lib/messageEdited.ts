import type { Message } from '@/entities/message/types/message.types';

/**
 * «Изменено» показываем только если бэк явно пометил статус Updated **и** updated реально позже created.
 * Двойная проверка защищает от ложных меток в гонках: если WS на свежий send почему-то прилетает с messageType=updated,
 * но updated == created — это всё ещё свежее сообщение, а не правка.
 */
export function messageShowsEditedLabel(
	message: Pick<Message, 'messageType' | 'created' | 'updated'>,
): boolean {
	if (message.messageType !== 'Updated') return false;
	if (!message.created || !message.updated) return false;
	const c = new Date(message.created).getTime();
	const u = new Date(message.updated).getTime();
	if (!Number.isFinite(c) || !Number.isFinite(u)) return false;
	/** Полсекунды зазора, чтобы дрейф часов между бэком и БД не давал ложных срабатываний на новых сообщениях. */
	return u - c >= 500;
}
