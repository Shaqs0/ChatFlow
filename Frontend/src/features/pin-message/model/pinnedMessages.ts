import { createEvent, createStore, sample } from 'effector';
import type { PinnedMessage, PinnedMessagesResponse } from '../api/fetchPinnedMessages';
import { fetchPinnedMessagesFx } from './fetchPinnedMessagesFx';
import {
	pinMessageForMeFx,
	unpinMessageForMeFx,
	pinMessageForAllFx,
	unpinMessageForAllFx,
} from './pinMessageFx';
import { messageDeleted } from '@/features/delete-message/model/deleteMessageFx';

export const pinnedMessagesRequested = createEvent<{ chatId: string }>();

export type PinnedMessagesState = {
	chatId: string | null;
	count: number;
	messages: PinnedMessage[];
};

export const $pinnedMessages = createStore<PinnedMessagesState>({
	chatId: null,
	count: 0,
	messages: [],
});

sample({
	clock: pinnedMessagesRequested,
	target: fetchPinnedMessagesFx,
});

sample({
	clock: fetchPinnedMessagesFx.done,
	fn: ({ params, result }: { params: { chatId: string }; result: PinnedMessagesResponse }) => ({
		chatId: params.chatId,
		messages: result.messages || [],
		count: (result.messages || []).length,
	}),
	target: $pinnedMessages,
});

sample({
	clock: [
		pinMessageForMeFx.done,
		unpinMessageForMeFx.done,
		pinMessageForAllFx.done,
		unpinMessageForAllFx.done,
	],
	fn: ({ params }) => ({ chatId: params.chatId }),
	target: pinnedMessagesRequested,
});

$pinnedMessages.on(messageDeleted, (state, { chatId, messageId }) => {
	if (state.chatId !== chatId) return state;
	if (!state.messages.some((m) => m.messageId === messageId)) return state;

	const nextMessages = state.messages.filter((m) => m.messageId !== messageId);
	return {
		...state,
		messages: nextMessages,
		count: Math.max(0, state.count - 1),
	};
});

