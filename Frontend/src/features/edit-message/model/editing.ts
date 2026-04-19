import { createEvent, createStore } from 'effector';

export const startEditing = createEvent<{ chatId: string; messageId: string; text: string }>();

export const cancelEditing = createEvent();

export const finishEditing = createEvent();

export const $editingMessage = createStore<{ chatId: string; messageId: string; text: string } | null>(
	null
)
	.on(startEditing, (_, payload) => payload)
	.reset([cancelEditing, finishEditing]);
