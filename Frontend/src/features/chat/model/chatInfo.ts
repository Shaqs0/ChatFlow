import { createEffect, createEvent, createStore, sample } from 'effector';
import { api } from '@/shared/api/baseQuery';
import type { ChatInfo, ChatInfoResponse } from '@/features/chat/types/chat.types';
import { checkEmptyChatRequested } from '@/features/chat/model/emptyChatManager';
import { router } from '@/app/providers/router.instance';

export const fetchChatInfoFx = createEffect(async (chatId: string) => {
	try {
		const { data } = await api.get<ChatInfoResponse>(`/chats/${chatId}/info`);
		return data.data;
	} catch (error: any) {
		if (error?.response?.status === 404) {
			checkEmptyChatRequested({ chatId });
			
			const currentChatId = (router.state.location.search as any)?.chatId;
			if (currentChatId === chatId) {
				router.navigate({ to: '/' });
			}
			
			throw error;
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

