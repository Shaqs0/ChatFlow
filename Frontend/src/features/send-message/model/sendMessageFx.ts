import { createEffect, createEvent, sample } from 'effector';
import { sendChatMessage, type SendMessageRequest } from '../../../shared/api/chat';
import { addMessage, updateMessage } from '../../../entities/message/model/store';
import { nanoid } from 'nanoid';
import { $chatInfo } from '../../chatInfo/model/store';

export const sendMessage = createEvent<{ text: string; senderId: string }>();

export const tempMessagePrepared = createEvent<{
  chatId: string;
  text: string;
  senderId: string;
  tempId: string;
}>();

export const sendMessageFx = createEffect<
  { chatId: string; text: string; tempId: string },
  { chatId: string; tempId: string; message: Awaited<ReturnType<typeof sendChatMessage>> }
>(async ({ chatId, text, tempId }) => {
	console.log('Calling sendMessageFx with chatId =', chatId, 'text =', text);
	const message = await sendChatMessage(chatId, { text } as SendMessageRequest);
	return { chatId, tempId, message };
});

sample({
	clock: sendMessage,
	source: $chatInfo,
	filter: (chatInfo) => !!chatInfo?.chatId,
	fn: (chatInfo, { text, senderId }) => ({
		chatId: chatInfo!.chatId,
		text,
		senderId,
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
		senderId,
		pending: true,
		error: false,
	}),
	target: addMessage,
});

sample({
	clock: sendMessageFx.doneData,
	fn: ({ message, chatId, tempId }) => ({
		messageId: tempId,
		chatId,
		text: message.text,
		created: message.created,
		senderId: message.ownerId,
		pending: false,
		error: false,
		serverId: message.messageId,
	}),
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
