import { createEffect } from 'effector';
import { fetchPinnedMessages } from '../api/fetchPinnedMessages';
import type { PinnedMessagesResponse } from '../api/fetchPinnedMessages';

export const fetchPinnedMessagesFx = createEffect<
  { chatId: string },
  PinnedMessagesResponse
>(async ({ chatId }) => {
	return await fetchPinnedMessages(chatId);
});
