import { createEffect, createEvent, sample, createStore } from 'effector';
import { api } from '../../../shared/api/baseQuery';
import { clearChatHistoryRequested } from './deleteChatFx';
import { $messages } from '../../../entities/message/model/store';

export interface EmptyChatCheckParams {
	chatId: string;
}

export const checkEmptyChatRequested = createEvent<EmptyChatCheckParams>();

const removeCheckingChat = createEvent<string>();

const $checkingChats = createStore<Set<string>>(new Set())
	.on(checkEmptyChatRequested, (state, { chatId }) => {
		const newSet = new Set(state);
		newSet.add(chatId);
		return newSet;
	})
	.on(removeCheckingChat, (state, chatId) => {
		const newSet = new Set(state);
		newSet.delete(chatId);
		return newSet;
	});

export const checkEmptyChatFx = createEffect(async ({ chatId }: EmptyChatCheckParams) => {
	try {
		const response = await api.get(`/chats/${chatId}/messages?limit=1&offset=0`);
		const messages = response.data?.data?.messages || [];
		return {
			chatId,
			isEmpty: messages.length === 0,
		};
	} catch (error: any) {
		const status = error?.response?.status;
		if (status === 404 || status === 403) {
			return { chatId, isEmpty: true };
		}

		const localMessages = $messages.getState();
		const hasLocalMessages = localMessages.some(
			(m) => m.chatId === chatId && !m.error && !m.pending
		);

		if (!hasLocalMessages) {
			return { chatId, isEmpty: true };
		}

		return { chatId, isEmpty: false };
	}
});

export const autoDeleteEmptyChatFx = createEffect(async ({ chatId }: EmptyChatCheckParams) => {
	const localMessages = $messages.getState();
	const hasLocalMessages = localMessages.some(
		(m) => m.chatId === chatId && !m.error && !m.pending
	);

	if (hasLocalMessages) {
		return { chatId, isEmpty: false };
	}

	const result = await checkEmptyChatFx({ chatId });

	if (result.isEmpty) {
		clearChatHistoryRequested({ chatId });
	}

	return result;
});

sample({
	clock: checkEmptyChatRequested,
	source: $checkingChats,
	filter: (checkingChats, { chatId }) => !checkingChats.has(chatId),
	fn: (_, params) => params,
	target: autoDeleteEmptyChatFx,
});

autoDeleteEmptyChatFx.finally.watch(({ params }) => {
	if (params) {
		removeCheckingChat(params.chatId);
	}
});
