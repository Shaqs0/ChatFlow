import { createEffect, createEvent, sample } from 'effector';
import { addMessage, updateMessage } from '../../../entities/message/model/store';
import { nanoid } from 'nanoid';
import { sendChatMessage } from '../../../shared/api/chat';
import { $chatInfo } from '../../chat/model/chatInfo';
import type { Message } from '../../../entities/message/types/message.types';

export const sendMessage = createEvent<{ text: string; senderId: string }>();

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

	const message: Message =
		response?.data?.data?.messages?.[0] || 
		response?.data?.messages?.[0] ||      
		response?.data ||                       
		response ||                             
		null;

	if (!message) {
		console.warn('⚠️ sendMessageFx: unexpected API response', response);
		throw new Error('Message not returned from API');
	}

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
		senderId: message.senderId,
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

