import type { FetchMessagesResponse, MessagesResponse, SendMessageRequest } from '@/entities/message/types/message.types';
import { api } from '@/shared/api/baseQuery';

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

	const root: MessagesResponse | any = res.data;
	const data = root.data ?? root;

	return {
		messages: data.messages ?? data.items ?? [],
		pagination: data.pagination ?? {
			totalCount: (data.messages ?? data.items ?? []).length,
			returnedCount: (data.messages ?? data.items ?? []).length,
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