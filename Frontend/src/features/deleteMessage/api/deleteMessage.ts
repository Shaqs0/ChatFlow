import { api } from '../../../shared/api/baseQuery';

export async function deleteMessageApi(chatId: string, messageId: string) {
	const res = await api.delete(`/chats/${chatId}/messages/${messageId}`);
	if (res.status !== 204) {
		throw new Error('Ошибка при удалении сообщения');
	}
	return { chatId, messageId };
}
