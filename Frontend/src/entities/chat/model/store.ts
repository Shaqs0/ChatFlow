import { createEvent, createStore, createEffect, sample } from 'effector';
import { api } from '../../../shared/api/baseQuery';
import type { ChatListItem } from './chatList.types';

export type { ChatListItem as Chat } from './chatList.types';

export const chatsRefreshed = createEvent(); 
export const setChats = createEvent<ChatListItem[]>();
export const setChatsLoading = createEvent<boolean>();

export const $chats = createStore<ChatListItem[]>([])
	.on(setChats, (_, chats) => chats);

export const $chatsLoading = createStore<boolean>(false)
	.on(setChatsLoading, (_, loading) => loading);

export const fetchChatsFx = createEffect(async () => {
	const res = await api.get('/chats');
	const data = res.data.data as
		| {
				privateChats?: ChatListItem[];
				groupChats?: Array<{ chatId: string; title?: string; imageUrl?: string }>;
				chats?: ChatListItem[];
		  }
		| undefined;

	const privateChats: ChatListItem[] = data?.privateChats ?? [];
	const rawGroups = data?.groupChats ?? [];
	const groupChats: ChatListItem[] = rawGroups.map((g) => ({
		chatId: g.chatId,
		title: g.title ?? '',
		...(g.imageUrl ? { imageUrl: g.imageUrl } : {}),
	}));

	const fallback = data?.chats ?? [];
	if (fallback.length && !privateChats.length && !groupChats.length) {
		return Array.isArray(fallback) ? fallback : [];
	}

	return [...privateChats, ...groupChats];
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
