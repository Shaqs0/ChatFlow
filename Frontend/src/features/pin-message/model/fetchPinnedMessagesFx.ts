import { createEffect } from 'effector';
import { fetchPinnedMessages } from '../api/fetchPinnedMessages';
import type { PinnedMessagesResponse } from '../api/fetchPinnedMessages';

export const fetchPinnedMessagesFx = createEffect<
  { chatId: string },
  PinnedMessagesResponse
>(async ({ chatId }) => {
	console.groupCollapsed('[fetchPinnedMessagesFx]');
	console.log('📨 chatId:', chatId);

	const res = await fetchPinnedMessages(chatId);
	console.log('✅ Ответ от API:', res);
	console.groupEnd();

	return res;
});
