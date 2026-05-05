import { api } from '../../../shared/api/baseQuery';
import type { Message } from '../../../entities/message/types/message.types';

export async function editMessageApi(params: {
  chatId: string;
  messageId: string;
  text: string;
  /** Передаём для секретных чатов (бэк валидирует наличие). */
  signature?: string;
  keys?: Record<string, string>;
}): Promise<Message> {
	const { chatId, messageId, text, signature, keys } = params;

	const body: { text: string; signature?: string; keys?: Record<string, string> } = { text };
	if (signature) body.signature = signature;
	if (keys && Object.keys(keys).length > 0) body.keys = keys;

	const { data } = await api.put(`/chats/${chatId}/messages/${messageId}`, body);

	return data.data as Message;
}
