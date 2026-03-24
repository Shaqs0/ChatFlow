import { api } from '../../../shared/api/baseQuery';
import type { Message } from '../../../entities/message/types/message.types';

export async function editMessageApi(params: {
  chatId: string;
  messageId: string;
  text: string;
}): Promise<Message> {
	const { chatId, messageId, text } = params;

	const { data } = await api.put(`/chats/${chatId}/messages/${messageId}`, {
		text,
	});


	return data.data as Message;
}
