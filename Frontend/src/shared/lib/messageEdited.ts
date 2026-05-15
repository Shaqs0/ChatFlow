import type { Message } from '@/entities/message/types/message.types';

/** Только явное состояние редактирования с бэка; эвристика по updated создавала ложные метки. */
export function messageShowsEditedLabel(
	message: Pick<Message, 'messageType' | 'created' | 'updated'>,
): boolean {
	return message.messageType === 'Updated';
}
