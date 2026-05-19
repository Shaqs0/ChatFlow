import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import {
	enrichPinnedMessagesWithDecryption,
	fetchPinnedMessages,
} from '../api/fetchPinnedMessages';

const staleTimeMs = 20_000;

export type UsePinnedMessagesQueryOptions = {
	isSecret?: boolean;
	privateKeyUnlocked?: boolean;
	deviceId?: string;
};

/** Закреплённые в чате: кэш, инвалидация после pin/unpin. */
export function usePinnedMessagesQuery(
	chatId: string | undefined,
	options?: UsePinnedMessagesQueryOptions,
) {
	const { isSecret, privateKeyUnlocked, deviceId } = options ?? {};
	const decryptPinned =
		Boolean(isSecret && privateKeyUnlocked && deviceId && deviceId.length > 0);

	return useQuery({
		queryKey: chatId
			? ([...chatQueryKeys.pinned(chatId), decryptPinned ? 'e2e' : 'plain', deviceId ?? ''] as const)
			: (['chats', 'disabled', 'pinned'] as const),
		queryFn: async () => {
			const base = await fetchPinnedMessages(chatId!);
			if (!decryptPinned) return base;
			return enrichPinnedMessagesWithDecryption(chatId!, base, deviceId!);
		},
		enabled: Boolean(chatId),
		staleTime: staleTimeMs,
		placeholderData: keepPreviousData,
		select: (data) => {
			const messages = data.messages || [];
			return { count: messages.length, messages };
		},
	});
}
