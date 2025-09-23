import { api } from '../../../shared/api/baseQuery';

export async function getChats() {
	const res = await api.get('/chats');
	return res.data;
}

export async function getChatMessages(chatId: string, limit = 30, offset = 0) {
	const res = await api.get(`/chats/${chatId}/messages`, {
		params: { limit, offset },
	});
	return res.data; 
}

export async function createChat(payload: { participantId: string }) {
	const res = await api.post('/chats/private', payload);
	return res.data;
}
