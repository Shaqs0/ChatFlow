import { createEffect } from 'effector';
import type { FetchMessagesResponse } from '../../../entities/message/types/message.types';
import { checkEmptyChatRequested } from '../../../features/chat/model/emptyChatManager';
import { getChatMessages } from '@/entities/api/chat';

export const fetchMessagesFx = createEffect<
	{ chatId: string; limit?: number; offset?: number },
	FetchMessagesResponse
>(async ({ chatId, limit = 30, offset = 0 }) => {
	try {
		return await getChatMessages(chatId, limit, offset);
	} catch (err: any) {
		if (err.response?.status === 404 || err.response?.status === 403) {
			checkEmptyChatRequested({ chatId });

			return {
				messages: [],
				pagination: {
					totalCount: 0,
					returnedCount: 0,
					limit,
					offset,
					nextOffset: offset,
				},
			};
		}
		throw err;
	}
});

