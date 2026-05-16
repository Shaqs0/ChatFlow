import { createEffect, createEvent, sample } from 'effector';
import { addMessage, updateMessage } from '../../../entities/message/model/store';
import { nanoid } from 'nanoid';
import { $editingMessage } from '../../edit-message/model/editing';
import type { Message, SendMessageRequest } from '../../../entities/message/types/message.types';
import { sendChatMessage } from '@/entities';
import { sendReplyChatMessage } from '@/entities/api/chatMessagesExtended';
import { chatsRefreshedAfterOwnSend } from '@/entities/chat/model/store';
import { $auth } from '@/features/auth/model/auth';
import { reconcileTempMessageWithServer } from '../../../entities/message/model/tempMessageReconciliation';
import { encryptForChat } from '@/entities/crypto/encryptForChat';
import i18n from 'i18next';
import { getAuthErrorMessage } from '@/shared/lib/getAuthErrorMessage';
import { clearReplyDraft } from './replyDraft';

export type SendMessageInput =
	| { kind: 'plain'; text: string; chatId: string; replyToMessageId?: string }
	| { kind: 'secret-private'; text: string; chatId: string; peerPersonId: string; replyToMessageId?: string }
	| { kind: 'secret-group'; text: string; chatId: string; replyToMessageId?: string };

export const sendMessage = createEvent<SendMessageInput>();

export const tempMessagePrepared = createEvent<{
	chatId: string;
	text: string;
	senderId: string;
	tempId: string;
	replyToMessageId?: string;
}>();

type SendMessageFxParams = {
	chatId: string;
	/** Plaintext, который пользователь видит в temp-сообщении. */
	text: string;
	tempId: string;
	/** Тип чата. Для секретных — text шифруется перед отправкой. */
	kind: SendMessageInput['kind'];
	peerPersonId?: string;
	myPersonId: string;
	replyToMessageId?: string;
};

export const sendMessageFx = createEffect<
	SendMessageFxParams,
	{ chatId: string; tempId: string; message: Message }
>(async ({ chatId, text, tempId, kind, peerPersonId, myPersonId, replyToMessageId }) => {
	let body: SendMessageRequest;
	if (kind === 'plain') {
		body = { text };
	} else if (kind === 'secret-private') {
		if (!peerPersonId) throw new Error('sendMessageFx: peerPersonId required for secret-private');
		const enc = await encryptForChat({
			kind: 'private',
			peerPersonId,
			myPersonId,
			plaintext: text,
		});
		body = { text: enc.text, signature: enc.signature, keys: enc.keys };
	} else {
		const enc = await encryptForChat({ kind: 'group', chatId, plaintext: text, myPersonId });
		body = { text: enc.text, signature: enc.signature, keys: enc.keys };
	}

	const message = replyToMessageId
		? await sendReplyChatMessage(chatId, replyToMessageId, body)
		: await sendChatMessage(chatId, body);

	if (!message?.messageId) {
		console.warn('⚠️ sendMessageFx: unexpected API response', message);
		throw new Error('Message not returned from API');
	}

	return { chatId, tempId, message };
});


sample({
	clock: sendMessage,
	source: $auth,
	filter: (auth, input) => !!input.chatId && !!auth?.personId,
	fn: (auth, input) => {
		const tempId = nanoid();
		return {
			chatId: input.chatId,
			text: input.text,
			senderId: auth!.personId,
			tempId,
			kind: input.kind,
			peerPersonId: input.kind === 'secret-private' ? input.peerPersonId : undefined,
			myPersonId: auth!.personId,
			replyToMessageId: input.replyToMessageId,
		} satisfies SendMessageFxParams & { senderId: string };
	},
	target: [tempMessagePrepared, sendMessageFx],
});

sample({
	clock: tempMessagePrepared,
	fn: ({ chatId, text, senderId, tempId, replyToMessageId }) => ({
		messageId: tempId,
		chatId,
		text,
		created: new Date().toISOString(),
		updated: new Date().toISOString(),
		senderId,
		messageType: 'Send' as const,
		pending: true,
		error: false,
		...(replyToMessageId ? { replyMessageId: replyToMessageId } : {}),
	}),
	target: addMessage,
});

sample({
	clock: sendMessageFx.done,
	source: { editing: $editingMessage, auth: $auth },
	fn: ({ editing, auth }, { params, result }) => {
		const { message, tempId } = result;
		const looksEncryptedFromKind =
			params.kind === 'secret-private' || params.kind === 'secret-group';
		const looksEncrypted =
			looksEncryptedFromKind ||
			(!!message.keys && Object.keys(message.keys).length > 0 && !!message.signature);
		const replyMessageId =
			message.replyMessageId ?? params.replyToMessageId ?? undefined;
		/**
		 * Свежий send — это всегда 'Send', даже если бэк по какой-то причине прислал 'Updated'.
		 * 'Updated' меняется только через явный editMessage flow.
		 */
		return {
			tempMessageId: tempId,
			serverMessageId: message.messageId,
			senderId:
				auth?.personId ??
				message.senderId ??
				(message as any)?.OwnerId ??
				(message as any)?.ownerId,
			text: message.text,
			created: message.created,
			updated: message.created ?? message.updated,
			messageType: 'Send' as const,
			attachments: message.attachments,
			editing,
			replyMessageId,
			/** В E2E ответ сервера — ciphertext: оставляем оригинал, который видит пользователь. */
			keepLocalText: looksEncrypted,
		};
	},
	target: reconcileTempMessageWithServer,
});


sample({
	clock: sendMessageFx.fail,
	fn: ({ params, error }) => ({
		messageId: params.tempId,
		pending: false,
		error: true,
		errorMessage: getAuthErrorMessage(error, i18n.t.bind(i18n), i18n.language),
	}),
	target: updateMessage,
});

sendMessageFx.done.watch(({ params }) => {
	chatsRefreshedAfterOwnSend(params.chatId);
});

sample({
	clock: sendMessageFx.done,
	filter: ({ params }) => Boolean(params.replyToMessageId),
	target: clearReplyDraft,
});

