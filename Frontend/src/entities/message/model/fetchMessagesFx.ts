import { createEffect } from 'effector';
import { getChatMessages } from '../../../shared/api/chat';
import type { FetchMessagesResponse } from '../../../entities/message/types/message.types';

export const fetchMessagesFx = createEffect<
  { chatId: string; limit?: number; offset?: number },
  FetchMessagesResponse
>(async ({ chatId, limit = 30, offset = 0 }) => {
	try {
		return await getChatMessages(chatId, limit, offset);
	} catch (err: any) {
		if (err.response?.status === 404) {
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

