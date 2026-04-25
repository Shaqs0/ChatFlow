import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { loadChatInfoRequest } from '../api/loadChatInfoRequest';
import type { LoadChatInfoParams, FetchChatInfoResult } from '../api/loadChatInfoRequest';

const staleTimeMs = 20_000;

type Args = { chatId: string | undefined; isGroup: boolean };

/**
 * Кэшированные данные для шапки и настроек группы; при refetch сразу обновляет UI.
 */
export function useChatInfoQuery({ chatId, isGroup }: Args) {
	return useQuery<FetchChatInfoResult, Error>({
		queryKey: chatId ? chatQueryKeys.info(chatId, isGroup) : (['chats', 'info', 'disabled'] as const),
		queryFn: () => loadChatInfoRequest({ chatId: chatId!, isGroup } as LoadChatInfoParams),
		enabled: Boolean(chatId),
		staleTime: staleTimeMs,
		placeholderData: keepPreviousData,
	});
}
