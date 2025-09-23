import { createEffect, createStore } from 'effector';
import { getChatMessages } from '../../chat/api/chatApi';


export const fetchMessagesFx = createEffect<
  { chatId: string },
  { messages: any[] }
>(async ({ chatId }) => {
	const res = await getChatMessages(chatId);
	return { messages: res.data?.messages ?? [] };
});

export const $messages = createStore<any[]>([])
	.on(fetchMessagesFx.doneData, (_, payload) => payload.messages);

export const $loading = fetchMessagesFx.pending;
