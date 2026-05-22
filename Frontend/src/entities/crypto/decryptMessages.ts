import i18n from 'i18next';
import type { Message } from '@/entities/message/types/message.types';
import { decryptIncomingMessage, looksLikeEncryptedPayload } from './messageCrypto';
import { getCachedPrivateKey } from './keyVault';

function notDecryptedText(): string {
	return i18n.t('chat.secret.cannotDecrypt');
}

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

export async function decryptMessages(messages: Message[], myDeviceId: string): Promise<Message[]> {
	const result: Message[] = new Array(messages.length);
	for (let i = 0; i < messages.length; i++) {
		result[i] = await decryptMessage(messages[i], myDeviceId);
	}
	return result;
}
