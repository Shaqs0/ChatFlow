import { createEffect, createEvent, sample } from 'effector';
import { addMessage, updateMessage } from '@/entities/message/model/store';
import { nanoid } from 'nanoid';
import { $editingMessage } from '@/features/edit-message/model/editing';
import type { Message } from '@/entities/message/types/message.types';
import { postChatMediaMessage } from '@/entities/api/chatMedia';
import { chatsRefreshedAfterOwnSend } from '@/entities/chat/model/store';
import { $auth } from '@/features/auth/model/auth';
import { reconcileTempMessageWithServer } from '@/entities/message/model/tempMessageReconciliation';

export const sendMediaMessage = createEvent<{ chatId: string; text: string; files: File[] }>();

const mediaUploadStarted = createEvent<{
	chatId: string;
	text: string;
	files: File[];
	senderId: string;
	tempId: string;
	placeholderCaption: string;
}>();

export const sendMediaMessageFx = createEffect<
	{ chatId: string; text: string; files: File[]; tempId: string },
	{ chatId: string; tempId: string; message: Message }
>(async ({ chatId, text, files, tempId }) => {
	const message = await postChatMediaMessage(chatId, {
		text: text.trim() || undefined,
		files,
	});
	if (!message?.messageId) {
		throw new Error('Media message not returned from API');
	}
	return { chatId, tempId, message };
});

sample({
	clock: sendMediaMessage,
	source: $auth,
	filter: (auth, { chatId, files }) => !!auth?.personId && !!chatId && files.length > 0,
	fn: (auth, { chatId, text, files }) => ({
		chatId,
		text,
		files,
		senderId: auth!.personId,
		tempId: nanoid(),
		placeholderCaption: text.trim() || files.map((f) => f.name).join(', '),
	}),
	target: mediaUploadStarted,
});

sample({
	clock: mediaUploadStarted,
	fn: ({ chatId, placeholderCaption, senderId, tempId }) => ({
		messageId: tempId,
		chatId,
		text: placeholderCaption,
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
	clock: mediaUploadStarted,
	fn: ({ chatId, text, files, tempId }) => ({ chatId, text, files, tempId }),
	target: sendMediaMessageFx,
});

sample({
	clock: sendMediaMessageFx.doneData,
	source: { editing: $editingMessage, auth: $auth },
	fn: ({ editing, auth }, { message, tempId }) => ({
		tempMessageId: tempId,
		serverMessageId: message.messageId,
		senderId:
			auth?.personId ??
			message.senderId ??
			(message as { OwnerId?: string }).OwnerId ??
			(message as { ownerId?: string }).ownerId,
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
	clock: sendMediaMessageFx.fail,
	fn: ({ params }) => ({
		messageId: params.tempId,
		pending: false,
		error: true,
	}),
	target: updateMessage,
});

sendMediaMessageFx.done.watch(({ params }) => {
	chatsRefreshedAfterOwnSend(params.chatId);
});
