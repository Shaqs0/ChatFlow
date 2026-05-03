import { createEffect, createEvent, sample } from 'effector';
import { addMessage, updateMessage } from '../../../entities/message/model/store';
import { nanoid } from 'nanoid';
import { $editingMessage } from '../../edit-message/model/editing';
import type { Message } from '../../../entities/message/types/message.types';
import { sendChatMessage } from '@/entities';
import { chatsRefreshedAfterOwnSend } from '@/entities/chat/model/store';
import { $auth } from '@/features/auth/model/auth';
import { reconcileTempMessageWithServer } from '../../../entities/message/model/tempMessageReconciliation';

export const sendMessage = createEvent<{ text: string; chatId: string }>();

export const tempMessagePrepared = createEvent<{
	chatId: string;
	text: string;
	senderId: string;
	tempId: string;
}>();

export const sendMessageFx = createEffect<
	{ chatId: string; text: string; tempId: string },
	{ chatId: string; tempId: string; message: Message }
>(async ({ chatId, text, tempId }) => {
	const response = await sendChatMessage(chatId, { text });

	const message: Message = response?.data?.message || response;

	if (!message || !message.messageId) {
		console.warn('⚠️ sendMessageFx: unexpected API response', response);
		throw new Error('Message not returned from API');
	}

	return { chatId, tempId, message };
});




sample({
	clock: sendMessage,
	source: $auth,
	filter: (auth, { chatId }) => !!chatId && !!auth?.personId,
	fn: (auth, { text, chatId }) => ({
		chatId,
		text,
		senderId: auth!.personId,
		tempId: nanoid(),
	}),
	target: [tempMessagePrepared, sendMessageFx],
});

sample({
	clock: tempMessagePrepared,
	fn: ({ chatId, text, senderId, tempId }) => ({
		messageId: tempId,
		chatId,
		text,
		created: new Date().toISOString(),
		updated: new Date().toISOString(),
		senderId,
		messageType: 'Send' as const,
		pending: true,
		error: false,
	}),
	target: addMessage,
});

sample({
	clock: sendMessageFx.doneData,
	source: { editing: $editingMessage, auth: $auth },
	fn: ({ editing, auth }, { message, tempId }) => ({
		tempMessageId: tempId,
		serverMessageId: message.messageId,
		senderId:
			auth?.personId ??
			message.senderId ??
			(message as any)?.OwnerId ??
			(message as any)?.ownerId,
		text: message.text,
		created: message.created,
		updated: message.updated || message.created,
		messageType: message.messageType || 'Send',
		attachments: message.attachments,
		editing,
	}),
	target: reconcileTempMessageWithServer,
});


sample({
	clock: sendMessageFx.fail,
	fn: ({ params }) => ({
		messageId: params.tempId,
		pending: false,
		error: true,
	}),
	target: updateMessage,
});

sendMessageFx.done.watch(({ params }) => {
	chatsRefreshedAfterOwnSend(params.chatId);
});

