import { api } from '@/shared/api/baseQuery';
import { getGroup } from '@/entities/group';
import type { GroupDetails } from '@/entities/group';
import type { ChatInfo, PrivateChatInfoResponse } from '../types/chat.types';
import { checkEmptyChatRequested } from '../model/emptyChatManager';
import { router } from '@/app/providers/router.instance';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';

export type LoadChatInfoParams = { chatId: string; isGroup: boolean };

export type FetchChatInfoResult = { chatInfo: ChatInfo; groupDetails?: GroupDetails } | null;

function handleChatNotFound(chatId: string) {
	checkEmptyChatRequested({ chatId });

	const currentChatId = getChatIdFromSearch(router.state.location.search);
	if (currentChatId === chatId) {
		router.navigate({ to: '/', search: {} });
	}
}

/** Загрузка шапки чата: приват или группа (с fallback на getGroup). */
export async function loadChatInfoRequest(params: LoadChatInfoParams): Promise<FetchChatInfoResult> {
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
}
