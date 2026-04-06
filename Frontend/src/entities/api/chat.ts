import type { FetchMessagesResponse, MessagesResponse, SendMessageRequest } from '../../entities/message/types/message.types';
import { api } from '../../shared/api/baseQuery';
import { normalizeMessage } from '../message/model/normalizeMessage';

export async function getChats() {
	const res = await api.get('/chats');
	return res.data;
}

export async function getChatMessages(
	chatId: string,
	limit = 30,
	offset = 0
): Promise<FetchMessagesResponse> {
	const res = await api.get(`/chats/${chatId}/messages`, {
		params: { limit, offset },
	});

	type ChatMessagesPayload = {
		messages?: Array<Record<string, unknown>>;
		items?: Array<Record<string, unknown>>;
		pagination?: FetchMessagesResponse['pagination'];
	};

	const root = res.data as MessagesResponse | { data?: ChatMessagesPayload };
	const data = (root as { data?: ChatMessagesPayload }).data ?? (root as ChatMessagesPayload);
	const rawMessages: Array<Record<string, unknown>> = data.messages ?? data.items ?? [];
	const messages = rawMessages.map(normalizeMessage);

	return {
		messages,
		pagination: data.pagination ?? {
			totalCount: messages.length,
			returnedCount: messages.length,
			limit,
			offset,
			nextOffset: offset,
		},
	};
}

export async function createChat(payload: { participantId: string }) {
	const res = await api.post('/chats/private', payload);
	return res.data;
}


export async function sendChatMessage(chatId: string, body: SendMessageRequest) {
	const res = await api.post(
		`/chats/${chatId}/messages/send`,
		body,
	
		
	);
	return res.data.data.message;
}