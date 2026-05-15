import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import type { ChatListItem } from '@/entities/chat/model/chatList.types';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { fetchChatLastMessage } from '@/entities/chat/api/fetchChatLastMessage';

/** Сортировка как в Telegram: чат с более новым последним сообщением выше. */
export function useChatsSortedByLastActivity(chats: ChatListItem[]): ChatListItem[] {
	const results = useQueries({
		queries: chats.map((chat) => ({
			queryKey: chatQueryKeys.lastMessage(chat.chatId),
			queryFn: () => fetchChatLastMessage(chat.chatId),
			staleTime: 30_000,
		})),
	});

	const sortKey = results.map((q) => `${q.data?.messageId ?? ''}:${q.data?.created ?? ''}`).join('|');

	/* sortKey отражает данные запросов; results меняет ссылку каждый рендер */
	// eslint-disable-next-line react-hooks/exhaustive-deps -- см. sortKey
	return useMemo(() => {
		const enriched = chats.map((chat, i) => {
			const created = results[i]?.data?.created;
			const ts = created ? Date.parse(created) : 0;
			return { chat, ts };
		});
		return [...enriched].sort((a, b) => b.ts - a.ts).map((x) => x.chat);
	}, [chats, sortKey]);
}
