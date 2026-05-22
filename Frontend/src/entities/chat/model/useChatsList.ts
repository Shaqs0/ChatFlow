import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { chatQueryKeys } from '../api/chatQueryKeys';
import { fetchChatsList } from '../api/chatsListApi';

const staleTimeMs = 30_000;

export function useChatsList() {
	return useQuery({
		queryKey: chatQueryKeys.list(),
		queryFn: fetchChatsList,
		staleTime: staleTimeMs,
		gcTime: 1000 * 60 * 60 * 24,
		placeholderData: keepPreviousData,
	});
}
