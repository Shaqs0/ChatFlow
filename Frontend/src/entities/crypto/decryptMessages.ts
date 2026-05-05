import i18n from 'i18next';
import type { Message } from '@/entities/message/types/message.types';
import { decryptIncomingMessage, looksLikeEncryptedPayload } from './messageCrypto';
import { getCachedPrivateKey } from './keyVault';

/**
 * Маркер сообщения, которое расшифровать не удалось.
 * Локализованную строку берём через i18n, чтобы UI компоненты не трогать.
 */
function notDecryptedText(): string {
	return i18n.t('chat.secret.cannotDecrypt');
}

/**
 * Расшифровать одно сообщение «на лету», если оно похоже на E2E.
 * - Не трогаем pending сообщения (это локальный temp с plaintext).
 * - Если ключ устройства ещё не разблокирован — оставляем text как есть.
 *   После разблокировки — useChatMessages дернёт refetch, и здесь уже сработает.
 */
export async function decryptMessage(message: Message, myDeviceId: string): Promise<Message> {
	if (message.pending) return message;
	if (!looksLikeEncryptedPayload({ text: message.text, keys: message.keys, signature: message.signature })) {
		return message;
	}
	const myPrivateKey = getCachedPrivateKey();
	if (!myPrivateKey) return message;

	const plaintext = await decryptIncomingMessage(
		{ text: message.text, keys: message.keys, signature: message.signature },
		myDeviceId,
		myPrivateKey,
	);

	if (plaintext === null) {
		return { ...message, text: notDecryptedText(), error: true };
	}
	return { ...message, text: plaintext };
}

/**
 * Батчевая расшифровка списка сообщений (после fetch /messages).
 * Дёргаем последовательно, чтобы не перегружать subtle-API; объём — десятки.
 */
export async function decryptMessages(messages: Message[], myDeviceId: string): Promise<Message[]> {
	const result: Message[] = new Array(messages.length);
	for (let i = 0; i < messages.length; i++) {
		result[i] = await decryptMessage(messages[i], myDeviceId);
	}
	return result;
}
