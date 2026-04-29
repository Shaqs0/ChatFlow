import { AxiosError } from 'axios';
import { api } from '@/shared/api/baseQuery';
import type { ApiResponse } from '@/entities/types/common';
import type { Message } from '@/entities/message/types/message.types';
import { normalizeMessage } from '@/entities/message/model/normalizeMessage';

export async function fetchChatLastMessage(chatId: string): Promise<Message | null> {
	try {
		const { data } = await api.get<ApiResponse<Message>>(`/chats/${chatId}/messages/last`);
		if (!data?.successfully || !data.data) return null;
		return normalizeMessage(data.data);
	} catch (e) {
		if (e instanceof AxiosError && e.response?.status === 404) return null;
		throw e;
	}
}
