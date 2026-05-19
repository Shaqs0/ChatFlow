import { createEvent, createStore, sample } from 'effector';
import { messageIdMigratedForEditing } from '@/entities/message/model/messageIdMigrated';

export const startEditing = createEvent<{ chatId: string; messageId: string; text: string }>();

export const cancelEditing = createEvent();

export const finishEditing = createEvent();

export const $editingMessage = createStore<{ chatId: string; messageId: string; text: string } | null>(
	null
)
	.on(startEditing, (_, payload) => payload)
	.reset([cancelEditing, finishEditing]);

sample({
	clock: messageIdMigratedForEditing,
	filter: ({ editing, oldMessageId }) => Boolean(editing && editing.messageId === oldMessageId),
	fn: ({ editing, newMessageId }) => ({
		chatId: editing!.chatId,
		messageId: newMessageId,
		text: editing!.text,
	}),
	target: startEditing,
});
