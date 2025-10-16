import { api } from '../../../shared/api/baseQuery';

export async function pinMessage(chatId: string, messageId: string) {
	try {
		const { data } = await api.post(`/chats/${chatId}/messages/${messageId}/pinned`);
		console.log('[API pinMessage] Ответ сервера:', data);
		return data;
	} catch (error) {
		console.error('[API pinMessage] Ошибка:', error);
		throw error;
	}
}
