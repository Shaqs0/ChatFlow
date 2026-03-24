import { api } from '../../../shared/api/baseQuery';

export interface PinnedMessage {
  messageId: string;
  text: string;
}

export interface PinnedMessagesResponse {
  countPinnedMessage: number;
  messages: PinnedMessage[];
}

export async function fetchPinnedMessages(chatId: string) {
	const { data } = await api.get(`/chats/${chatId}/messages/pinned`);
	return data.data as PinnedMessagesResponse;
}
