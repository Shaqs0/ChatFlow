import { createEvent } from 'effector';
import type { Message } from '../types/message.types';
import { replaceMessageId, updateMessage } from './store';
import { startEditing } from '../../../features/edit-message/model/editing';

export type EditingState = { chatId: string; messageId: string; text: string } | null;

export function findTempMessageByContent(
	messages: Message[],
	text: string,
	senderId: string,
	timeThresholdMs = 5000
): string | null {
	const now = new Date();

	for (const msg of messages) {
		if (!msg.created) continue;
		if (
			msg.pending &&
			msg.text === text &&
			msg.senderId === senderId &&
			Math.abs(now.getTime() - new Date(msg.created).getTime()) < timeThresholdMs
		) {
			return msg.messageId;
		}
	}

	return null;
}

/**
 * Последнее pending-сообщение от пользователя в чате (для E2E: WS приходит с ciphertext,
 * совпадение по тексту с temp не сработает).
 */
export function findLatestPendingOwnSend(
	messages: Message[],
	chatId: string,
	senderId: string,
	timeThresholdMs = 60_000,
): string | null {
	const now = Date.now();
	let best: { id: string; ts: number } | null = null;
	for (const msg of messages) {
		if (!msg.pending || msg.chatId !== chatId || msg.senderId !== senderId) continue;
		if (!msg.created) continue;
		const ts = new Date(msg.created).getTime();
		if (Number.isNaN(ts) || Math.abs(now - ts) >= timeThresholdMs) continue;
		if (!best || ts > best.ts) best = { id: msg.messageId, ts };
	}
	return best?.id ?? null;
}

type ReconcileTempMessageParams = {
	tempMessageId: string;
	serverMessageId: string;
	senderId?: string;
	text: string;
	created?: string;
	updated?: string;
	messageType?: Message['messageType'];
	attachments?: Message['attachments'];
	replyMessageId?: string | null;
	editing: EditingState;
	/**
	 * Если true, поле `text` от сервера НЕ записываем в стор:
	 * для E2E-чатов сервер возвращает ciphertext, а пользователю нужен оригинал.
	 */
	keepLocalText?: boolean;
};

/**
 * Связывает локальный pending `tempMessageId` с пришедшим серверным `serverMessageId`:
 * обновляет данные сообщения, заменяет id и синхронизирует текущее редактирование.
 */
export const reconcileTempMessageWithServer = createEvent<ReconcileTempMessageParams>();

reconcileTempMessageWithServer.watch(
	({
		tempMessageId,
		serverMessageId,
		senderId,
		text,
		created,
		updated,
		messageType,
		attachments,
		replyMessageId,
		editing,
		keepLocalText,
	}) => {
		const patch: Partial<Message> & { messageId: string } = {
			messageId: tempMessageId,
			created,
			updated: updated ?? created,
			messageType: messageType ?? 'Send',
			pending: false,
			error: false,
			errorMessage: undefined,
			serverId: serverMessageId,
		};
		if (!keepLocalText) {
			patch.text = text;
		}

		if (senderId) patch.senderId = senderId;
		if (attachments !== undefined) patch.attachments = attachments;
		if (replyMessageId !== undefined) patch.replyMessageId = replyMessageId;

		updateMessage(patch);

		if (tempMessageId !== serverMessageId) {
			replaceMessageId({
				oldId: tempMessageId,
				newId: serverMessageId,
			});
		}

		if (editing && editing.messageId === tempMessageId) {
			startEditing({
				chatId: editing.chatId,
				messageId: serverMessageId,
				text: editing.text,
			});
		}
	}
);

