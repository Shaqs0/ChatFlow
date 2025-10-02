import { createEffect, createEvent, createStore, sample } from 'effector';
import { api } from '../../../shared/api/baseQuery';

export interface ChatInfo {
  chatId: string;
  title: string;
  imageUrl: string;
}

export interface ChatInfoResponse {
  message: string;
  successfully: boolean;
  status: number;
  type: string;
  errors?: string;
  data: ChatInfo;
}

export const fetchChatInfoFx = createEffect(async (chatId: string) => {
	const { data } = await api.get<ChatInfoResponse>(`/chats/${chatId}/info`);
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
