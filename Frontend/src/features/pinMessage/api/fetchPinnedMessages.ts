import { api } from '@/shared/api/baseQuery';
import { fetchChatMessageById } from '@/entities/api/chatMessagesExtended';
import { decryptMessage } from '@/entities/crypto/decryptMessages';

export interface PinnedMessage {
	messageId: string;
	text: string;
}

export interface PinnedMessagesResponse {
	countPinnedMessage: number;
	messages: PinnedMessage[];
}

export async function fetchPinnedMessages(chatId: string): Promise<PinnedMessagesResponse> {
	const { data } = await api.get(`/chats/${chatId}/pinned`);
	return data.data as PinnedMessagesResponse;
}

/**
 * Для секретных чатов бэкенд в `/pinned` отдаёт только ciphertext в `text` без `keys`.
 * Подгружаем полное сообщение по id и расшифровываем на клиенте (как в ленте).
 */
export async function enrichPinnedMessagesWithDecryption(
	chatId: string,
	base: PinnedMessagesResponse,
	myDeviceId: string,
): Promise<PinnedMessagesResponse> {
	const list = base.messages ?? [];
	if (list.length === 0) return base;

	const messages: PinnedMessage[] = [];
	for (const pin of list) {
		try {
			const full = await fetchChatMessageById(chatId, pin.messageId);
			const dec = await decryptMessage({ ...full, pending: false }, myDeviceId);
			messages.push({ messageId: pin.messageId, text: dec.text });
		} catch {
			messages.push(pin);
		}
	}
	return {
		countPinnedMessage: base.countPinnedMessage ?? messages.length,
		messages,
	};
}
