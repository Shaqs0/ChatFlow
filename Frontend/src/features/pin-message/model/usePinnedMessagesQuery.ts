import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { fetchPinnedMessages } from '../api/fetchPinnedMessages';
const staleTimeMs = 20_000;

/** Закреплённые в чате: кэш, инвалидация после pin/unpin. */
export function usePinnedMessagesQuery(chatId: string | undefined) {
	return useQuery({
		queryKey: chatId ? chatQueryKeys.pinned(chatId) : (['chats', 'disabled', 'pinned'] as const),
		queryFn: () => fetchPinnedMessages(chatId!),
		enabled: Boolean(chatId),
		staleTime: staleTimeMs,
		placeholderData: keepPreviousData,
		select: (data) => {
			const messages = data.messages || [];
			return { count: messages.length, messages };
		},
	});
}
