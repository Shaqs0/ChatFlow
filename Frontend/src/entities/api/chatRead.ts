import { api } from '@/shared/api/baseQuery';
import type { ApiResponse } from '@/entities/types/common';

export async function fetchMessageReadCount(chatId: string, messageId: string): Promise<number> {
	const { data } = await api.get<ApiResponse<{ count: number }>>(
		`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/read/count`,
	);
	const n = data.data?.count;
	return typeof n === 'number' && Number.isFinite(n) ? n : 0;
}

export async function fetchChatUnreadCount(chatId: string): Promise<number> {
	const { data } = await api.get<ApiResponse<{ count: number }>>(
		`/chats/${encodeURIComponent(chatId)}/messages/unread`,
	);
	const n = data.data?.count;
	return typeof n === 'number' && Number.isFinite(n) ? n : 0;
}
