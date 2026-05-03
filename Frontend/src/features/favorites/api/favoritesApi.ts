import { api } from '@/shared/api/baseQuery';
import type { ApiResponse } from '@/entities/types/common';

export type FavoritesChatPayload = {
	chatId: string;
};

export async function fetchFavoritesChatId(): Promise<string> {
	const { data } = await api.get<ApiResponse<FavoritesChatPayload>>('/chats/favorites');
	const chatId = data.data?.chatId;
	if (typeof chatId !== 'string' || !chatId.trim()) {
		throw new Error('Favorites chat id missing in response');
	}
	return chatId;
}
