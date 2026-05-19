import { createEvent } from 'effector';

export type ActiveEditingState = {
	chatId: string;
	messageId: string;
	text: string;
} | null;

export const messageIdMigratedForEditing = createEvent<{
	oldMessageId: string;
	newMessageId: string;
	editing: ActiveEditingState;
}>();
