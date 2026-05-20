import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import type { ChatListItem } from '@/entities/chat/model/chatList.types';
import { sortChatsByLastMessageCreated } from '@/entities/chat/lib/sortChatsByLastMessageCreated';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { fetchChatLastMessage } from '@/entities/chat/api/fetchChatLastMessage';

export function useChatsSortedByLastActivity(chats: ChatListItem[]): ChatListItem[] {
	const results = useQueries({
		queries: chats.map((chat) => ({
			queryKey: chatQueryKeys.lastMessage(chat.chatId),
			queryFn: () => fetchChatLastMessage(chat.chatId),
			staleTime: 30_000,
		})),
	});

	const sortKey = results.map((q) => `${q.data?.messageId ?? ''}:${q.data?.created ?? ''}`).join('|');

	return useMemo(() => {
		const createdList = results.map((q) => q.data?.created);
		return sortChatsByLastMessageCreated(chats, createdList);
	}, [chats, sortKey]);
}
