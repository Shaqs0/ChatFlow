import { createEffect, createEvent, createStore, sample } from 'effector';
import { api } from '../../../shared/api/baseQuery';
import type { ChatInfo, ChatInfoResponse } from '../types/chat.types';

export const fetchChatInfoFx = createEffect(async (chatId: string) => {
	const { data } = await api.get<ChatInfoResponse>(`/chats/${chatId}/info`);
	console.log('[fetchChatInfoFx] response:', data.data);
	return data.data;
});

export const loadChatInfo = createEvent<string>();
export const clearChatInfo = createEvent();

export const $chatInfo = createStore<ChatInfo | null>(null)
	.on(fetchChatInfoFx.doneData, (_, chatInfo) => chatInfo)
	.reset(clearChatInfo);

sample({
	clock: loadChatInfo,
	target: fetchChatInfoFx,
});
