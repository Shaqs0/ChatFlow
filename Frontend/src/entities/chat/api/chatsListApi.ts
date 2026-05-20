import { buildGroupMainPhotoUrl } from '@/entities/group/api/groupPhotosApi';
import { api } from '@/shared/api/baseQuery';
import type { ChatListItem, PrivateChatListItem } from '../model/chatList.types';

type RawPrivate = { chatId: string; targetPersonId: string };
type RawGroup = { chatId: string; title?: string; imageUrl?: string };

export async function fetchChatsList(): Promise<ChatListItem[]> {
	const res = await api.get('/chats');
	type ChatsPayload = {
		privateChats?: RawPrivate[];
		secretChats?: RawPrivate[];
		groupChats?: RawGroup[];
		chats?: ChatListItem[];
	};
	const data = res.data.data as ChatsPayload | undefined;

	const privateChats: PrivateChatListItem[] = (data?.privateChats ?? []).map((c) => ({
		chatId: c.chatId,
		targetPersonId: c.targetPersonId,
	}));
	const secretChats: PrivateChatListItem[] = (data?.secretChats ?? []).map((c) => ({
		chatId: c.chatId,
		targetPersonId: c.targetPersonId,
		secret: true,
	}));
	const rawGroups = data?.groupChats ?? [];
	const groupChats: ChatListItem[] = rawGroups.map((g) => ({
		chatId: g.chatId,
		title: g.title ?? '',
		...(g.imageUrl ? { imageUrl: buildGroupMainPhotoUrl(g.chatId, g.imageUrl) } : {}),
	}));

	const fallback = data?.chats ?? [];
	if (fallback.length && !privateChats.length && !groupChats.length && !secretChats.length) {
		return Array.isArray(fallback) ? fallback : [];
	}

	return [...privateChats, ...secretChats, ...groupChats];
}
