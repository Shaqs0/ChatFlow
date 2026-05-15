import { createEffect, createEvent, sample } from 'effector';
import { deleteMessageApi } from '../api/deleteMessage';
import { $messages, setMessages } from '../../../entities/message/model/store';
import { refreshSidebarForChat } from '@/entities/chat/model/store';

export const deleteMessageFx = createEffect(
	async ({ chatId, messageId }: { chatId: string; messageId: string }) => {
		return await deleteMessageApi(chatId, messageId);
	},
);

export const messageDeleted = createEvent<{ chatId: string; messageId: string }>();

sample({
	clock: deleteMessageFx.doneData,
	target: messageDeleted,
});

sample({
	clock: messageDeleted,
	source: $messages,
	fn: (messages, { messageId }) => messages.filter((m) => m.messageId !== messageId),
	target: setMessages,
});

deleteMessageFx.done.watch(({ params }) => {
	refreshSidebarForChat(params.chatId);
});
