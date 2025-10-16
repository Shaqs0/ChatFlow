import { api } from '../../../shared/api/baseQuery';

export async function deleteMessageApi(chatId: string, messageId: string) {
	const res = await api.delete(`/chats/${chatId}/messages/${messageId}`);
	if (!res.ok && res.status !== 204) {
		const err = await res.json().catch(() => ({}));
		throw new Error(err?.message ?? 'Ошибка при удалении сообщения');
	}
	return { chatId, messageId };
}
