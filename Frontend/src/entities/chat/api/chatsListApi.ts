import { api } from '@/shared/api/baseQuery';
import type { ChatListItem } from '../model/chatList.types';

export async function fetchChatsList(): Promise<ChatListItem[]> {
	const res = await api.get('/chats');
	const data = res.data.data as
		| {
				privateChats?: ChatListItem[];
				groupChats?: Array<{ chatId: string; title?: string; imageUrl?: string }>;
				chats?: ChatListItem[];
		  }
		| undefined;

	const privateChats: ChatListItem[] = data?.privateChats ?? [];
	const rawGroups = data?.groupChats ?? [];
	const groupChats: ChatListItem[] = rawGroups.map((g) => ({
		chatId: g.chatId,
		title: g.title ?? '',
		...(g.imageUrl ? { imageUrl: g.imageUrl } : {}),
	}));

	const fallback = data?.chats ?? [];
	if (fallback.length && !privateChats.length && !groupChats.length) {
		return Array.isArray(fallback) ? fallback : [];
	}

	return [...privateChats, ...groupChats];
}
