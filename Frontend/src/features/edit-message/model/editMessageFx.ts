import { createEffect, createEvent, sample } from 'effector';
import { editMessageApi } from '../api/editMessageApi';
import { updateMessage } from '../../../entities/message/model/store';
import type { Message } from '../../../entities/message/types/message.types';

export const editMessage = createEvent<{ chatId: string; messageId: string; text: string }>();

export const editMessageFx = createEffect<
	{ chatId: string; messageId: string; text: string },
	Message
>(async (params) => {
	return await editMessageApi(params);
});

sample({
	clock: editMessage,
	fn: ({ messageId, text }) => ({
		messageId,
		text,
		pending: true,
	}),
	target: updateMessage,
});

sample(editMessageFx.doneData, updateMessage, (message) => ({
	messageId: message.messageId,
	text: message.text,
	pending: false,
	error: false,
	messageType: 'Updated',
	updated: message.updated,
}));

sample({
	clock: editMessage,
	target: editMessageFx,
});
