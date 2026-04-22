import { createEffect, createEvent, createStore, sample } from 'effector';
import { api } from '../../../shared/api/baseQuery';
import type { ChatInfo, PrivateChatInfoResponse } from '../types/chat.types';
import { checkEmptyChatRequested } from './emptyChatManager';
import { router } from '@/app/providers/router.instance';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';
import { getGroup } from '@/entities/group';
import type { GroupDetails } from '@/entities/group';

export type LoadChatInfoParams = { chatId: string; isGroup: boolean };

export type FetchChatInfoResult = { chatInfo: ChatInfo; groupDetails?: GroupDetails } | null;

function handleChatNotFound(chatId: string) {
	checkEmptyChatRequested({ chatId });

	const currentChatId = getChatIdFromSearch(router.state.location.search);
	if (currentChatId === chatId) {
		router.navigate({ to: '/', search: {} });
	}
}

export const fetchChatInfoFx = createEffect<LoadChatInfoParams, FetchChatInfoResult>(async (params) => {
	const { chatId, isGroup } = params;

	if (isGroup) {
		try {
			const details = await getGroup(chatId);
			return {
				chatInfo: {
					type: 'group',
					chatId: details.chatId,
					title: details.title,
					imageUrl: '',
				},
				groupDetails: details,
			};
		} catch (error: unknown) {
			const status = (error as { response?: { status?: number } })?.response?.status;
			if (status === 404 || status === 403) {
				handleChatNotFound(chatId);
				return null;
			}
			throw error;
		}
	}

	try {
		const { data } = await api.get<PrivateChatInfoResponse>(`/chats/${chatId}/info`);
		const d = data.data;
		return {
			chatInfo: {
				type: 'private',
				chatId: d.chatId,
				personId: d.personId,
				title: d.title,
				imageUrl: d.imageUrl,
			},
		};
	} catch (error: unknown) {
		const status = (error as { response?: { status?: number } })?.response?.status;
		if (status === 404 || status === 403) {
			try {
				const details = await getGroup(chatId);
				return {
					chatInfo: {
						type: 'group',
						chatId: details.chatId,
						title: details.title,
						imageUrl: '',
					},
					groupDetails: details,
				};
			} catch {
				handleChatNotFound(chatId);
				return null;
			}
		}
		throw error;
	}
});

export const loadChatInfo = createEvent<LoadChatInfoParams>();
export const clearChatInfo = createEvent();

export const $chatInfo = createStore<ChatInfo | null>(null)
	.on(fetchChatInfoFx.doneData, (_, result) => result?.chatInfo ?? null)
	.reset(clearChatInfo);

export const $groupDetails = createStore<GroupDetails | null>(null)
	.on(fetchChatInfoFx.doneData, (_, result) => result?.groupDetails ?? null)
	.reset(clearChatInfo);

sample({
	clock: loadChatInfo,
	target: fetchChatInfoFx,
});
