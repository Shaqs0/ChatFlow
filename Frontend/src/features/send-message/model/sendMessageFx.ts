import { createEffect, createEvent, sample } from 'effector';
import { addMessage, updateMessage, replaceMessageId } from '../../../entities/message/model/store';
import { nanoid } from 'nanoid';
import { sendChatMessage } from '../../../shared/api/chat';
import { $chatInfo } from '../../chat/model/chatInfo';
import { $session } from '../../auth/model/auth';
import { $editingMessage, startEditing } from '../../edit-message/model/editing';
import type { Message } from '../../../entities/message/types/message.types';

export const sendMessage = createEvent<{ text: string }>();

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
	source: { chatInfo: $chatInfo, session: $session },
	filter: ({ chatInfo, session }) => !!chatInfo?.chatId && !!session?.personId,
	fn: ({ chatInfo, session }, { text }) => ({
		chatId: chatInfo!.chatId,
		text,
		senderId: session!.personId,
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
	filter: ({ message, tempId }) => tempId !== message.messageId,
	fn: ({ message, tempId }) => ({
		oldId: tempId,
		newId: message.messageId,
	}),
	target: replaceMessageId,
});

sample({
	clock: sendMessageFx.doneData,
	source: $editingMessage,
	filter: (editing, { tempId }) => !!editing && editing.messageId === tempId,
	fn: (editing, { message }) => ({
		chatId: editing!.chatId,
		messageId: message.messageId,
		text: editing!.text,
	}),
	target: startEditing,
});

sample({
	clock: sendMessageFx.doneData,
	fn: ({ message, chatId, tempId }) => {
		const serverId = message.messageId;
		return {
			messageId: tempId === serverId ? tempId : serverId,
			chatId,
			text: message.text,
			created: message.created,
			updated: message.updated || message.created,
			senderId: message.senderId,
			messageType: message.messageType || 'Send',
			pending: false,
			error: false,
		};
	},
	target: updateMessage,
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

