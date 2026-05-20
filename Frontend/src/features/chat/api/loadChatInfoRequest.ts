import { buildGroupMainPhotoUrl } from '@/entities/group/api/groupPhotosApi';
import { api } from '@/shared/api/baseQuery';
import { getGroup } from '@/entities/group';
import type { GroupDetails } from '@/entities/group';
import type { BackendChatType, ChatInfo, PrivateChatInfoResponse } from '../types/chat.types';
import { checkEmptyChatRequested } from '../model/emptyChatManager';
import { router } from '@/app/providers/router.instance';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';
import { publicKeysCache } from '@/entities/crypto/encryptForChat';

function backendTypeIsSecretPrivate(value: BackendChatType | number | undefined): boolean {
	if (value === undefined || value === null) return false;
	if (typeof value === 'string') return value === 'SecretPrivate';
	return value === 3;
}

function backendTypeIsFavorites(value: BackendChatType | number | undefined): boolean {
	if (value === undefined || value === null) return false;
	if (typeof value === 'string') return value === 'Favorites';
	return value === 2;
}

export type LoadChatInfoParams = { chatId: string; isGroup: boolean };

export type FetchChatInfoResult = { chatInfo: ChatInfo; groupDetails?: GroupDetails } | null;

function handleChatNotFound(chatId: string) {
	checkEmptyChatRequested({ chatId });

	const currentChatId = getChatIdFromSearch(router.state.location.search);
	if (currentChatId === chatId) {
		router.navigate({ to: '/', search: {} });
	}
}


export async function loadChatInfoRequest(params: LoadChatInfoParams): Promise<FetchChatInfoResult> {
	const { chatId, isGroup } = params;

	if (isGroup) {
		try {
			const details = await getGroup(chatId);
			if (details.typeGroup === 'Pri') {
				publicKeysCache.invalidateGroup(chatId);
			}
			const mainPhotoId =
				details.mainPhotoId ||
				(details as { MainPhotoId?: string }).MainPhotoId ||
				'';
			return {
				chatInfo: {
					type: 'group',
					/**
					 * Бэкенд создаёт `ChatType.SecretGroup` для `GroupTypeChat.Pri`.
					 * Поэтому фронт считает приватную группу секретной (E2E).
					 */
					secret: details.typeGroup === 'Pri',
					chatId: details.chatId,
					title: details.title,
					imageUrl: mainPhotoId ? buildGroupMainPhotoUrl(details.chatId, mainPhotoId) : '',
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
		const backendType = d.Type ?? d.type;
		return {
			chatInfo: {
				type: 'private',
				secret: backendTypeIsSecretPrivate(backendType),
				isFavorites: backendTypeIsFavorites(backendType),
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
				if (details.typeGroup === 'Pri') {
					publicKeysCache.invalidateGroup(chatId);
				}
				const mainPhotoId =
					details.mainPhotoId ||
					(details as { MainPhotoId?: string }).MainPhotoId ||
					'';
				return {
					chatInfo: {
						type: 'group',
						secret: details.typeGroup === 'Pri',
						chatId: details.chatId,
						title: details.title,
						imageUrl: mainPhotoId ? buildGroupMainPhotoUrl(details.chatId, mainPhotoId) : '',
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
