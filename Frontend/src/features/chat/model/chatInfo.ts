import { createEffect, createEvent, createStore, sample } from 'effector';
import { api } from '../../../shared/api/baseQuery';
import type { ChatInfo, ChatInfoResponse } from '../types/chat.types';
import { checkEmptyChatRequested } from './emptyChatManager';
import { router } from '@/app/providers/router.instance';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';


export const fetchChatInfoFx = createEffect<string, ChatInfo | null>(async (chatId: string) => {
	try {
		const { data } = await api.get<ChatInfoResponse>(`/chats/${chatId}/info`);
		return data.data;
	} catch (error: any) {
		const status = error?.response?.status;
		if (status === 404 || status === 403) {
			checkEmptyChatRequested({ chatId });

			const currentChatId = getChatIdFromSearch(router.state.location.search);
			if (currentChatId === chatId) {
				router.navigate({ to: '/', search: {} });
			}

			return null;
		}
		throw error;
	}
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

