import { createEffect, createEvent, sample } from 'effector';
import { api } from '../../../shared/api/baseQuery';
import { deleteChatForMeRequested } from './deleteChatFx';
import { $messages } from '../../../entities/message/model/store';

export interface EmptyChatCheckParams {
  chatId: string;
}

export const checkEmptyChatRequested = createEvent<EmptyChatCheckParams>();

export const checkEmptyChatFx = createEffect(async ({ chatId }: EmptyChatCheckParams) => {
	try {
		const response = await api.get(`/chats/${chatId}/messages?limit=1&offset=0`);
		const messages = response.data?.data?.messages || [];
		return {
			chatId,
			isEmpty: messages.length === 0,
		};
	} catch (error) {
		console.error('Error checking empty chat:', error);
		return { chatId, isEmpty: false };
	}
});

export const autoDeleteEmptyChatFx = createEffect(async ({ chatId }: EmptyChatCheckParams) => {
	const result = await checkEmptyChatFx({ chatId });

	if (result.isEmpty) {
		deleteChatForMeRequested({ chatId });
	}

	return result;
});

sample({
	clock: checkEmptyChatRequested,
	source: $messages,
	filter: (messages, { chatId }) => {
		const hasAnyMessage = messages.some(
			(m) => m.chatId === chatId && !m.error
		);
		return !hasAnyMessage; 
	},
	fn: (_, params) => params,
	target: autoDeleteEmptyChatFx,
});
