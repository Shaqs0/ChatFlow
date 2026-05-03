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
		messageType: 'Updated' as const,
		updated: new Date().toISOString(),
		pending: true,
		error: false,
	}),
	target: updateMessage,
});

sample({
	clock: editMessageFx.doneData,
	fn: (message) => ({
		messageId: message.messageId,
		text: message.text,
		pending: false,
		error: false,
		messageType: 'Updated' as const,
		updated: message.updated,
		...(message.attachments !== undefined ? { attachments: message.attachments } : {}),
	}),
	target: updateMessage,
});

sample({
	clock: editMessageFx.fail,
	fn: ({ params }) => ({
		messageId: params.messageId,
		pending: false,
		error: true,
	}),
	target: updateMessage,
});

sample({
	clock: editMessage,
	target: editMessageFx,
});
