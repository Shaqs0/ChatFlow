import { createEvent, createStore, createEffect, sample } from 'effector';
import { api } from '../../../shared/api/baseQuery';

export interface Chat {
  chatId: string;
  targetPersonId: string;
  title?: string;
  imageUrl?: string;
}

export const chatsRefreshed = createEvent(); 
export const setChats = createEvent<Chat[]>();
export const setChatsLoading = createEvent<boolean>();

export const $chats = createStore<Chat[]>([])
	.on(setChats, (_, chats) => chats);

export const $chatsLoading = createStore<boolean>(false)
	.on(setChatsLoading, (_, loading) => loading);

export const fetchChatsFx = createEffect(async () => {
	const res = await api.get('/chats');
	const data = res.data.data;
	
	const chats = data?.privateChats || data?.chats || data || [];
	
	return Array.isArray(chats) ? chats : [];
});

sample({
	clock: chatsRefreshed,
	target: setChatsLoading.prepend(() => true),
});

sample({
	clock: fetchChatsFx.finally,
	target: setChatsLoading.prepend(() => false),
});

sample({
	clock: chatsRefreshed,
	target: fetchChatsFx,
});

sample({
	clock: fetchChatsFx.doneData,
	target: setChats,
});
