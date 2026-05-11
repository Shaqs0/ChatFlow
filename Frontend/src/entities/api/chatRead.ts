import { api } from '@/shared/api/baseQuery';
import type { ApiResponse } from '@/entities/types/common';

export type MessageReadViewer = {
	name: string;
	surname: string;
	profileImageUrl: string | null;
	/** ISO-строка времени просмотра. */
	timeStamp: string;
};

function pickCountPayload(raw: unknown): number {
	if (raw == null || typeof raw !== 'object') return 0;
	const o = raw as Record<string, unknown>;
	const n = o.count ?? o.Count;
	return typeof n === 'number' && Number.isFinite(n) ? n : 0;
}

function normalizeReadViewer(raw: Record<string, unknown>): MessageReadViewer {
	const url = raw.profileImageUrl ?? raw.ProfileImageUrl;
	return {
		name: String(raw.name ?? raw.Name ?? ''),
		surname: String(raw.surname ?? raw.Surname ?? ''),
		profileImageUrl: typeof url === 'string' && url.length > 0 ? url : null,
		timeStamp: String(raw.timeStamp ?? raw.TimeStamp ?? ''),
	};
}


export async function postMarkMessageRead(chatId: string, messageId: string): Promise<void> {
	await api.post(`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/read`);
}


export async function fetchMessageReadRecipients(chatId: string, messageId: string): Promise<MessageReadViewer[]> {
	const { data } = await api.get<ApiResponse<unknown>>(
		`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/read`,
	);
	const inner = data.data;
	if (!Array.isArray(inner)) return [];
	return inner.map((item) => normalizeReadViewer(item as Record<string, unknown>));
}


export async function fetchMessageReadCount(chatId: string, messageId: string): Promise<number> {
	const { data } = await api.get<ApiResponse<unknown>>(
		`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/read/count`,
	);
	return pickCountPayload(data.data);
}


export async function fetchChatUnreadCount(chatId: string): Promise<number> {
	const { data } = await api.get<ApiResponse<unknown>>(
		`/chats/${encodeURIComponent(chatId)}/messages/unread`,
	);
	return pickCountPayload(data.data);
}
