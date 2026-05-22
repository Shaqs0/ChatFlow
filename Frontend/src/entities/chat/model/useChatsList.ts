import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { chatQueryKeys } from '../api/chatQueryKeys';
import { fetchChatsList } from '../api/chatsListApi';

/** Состав чата меняется через WS / явные invalidate; не дёргаем GET при каждом фокусе вкладки. */
const staleTimeMs = 5 * 60_000;
const gcTimeMs = 1000 * 60 * 60 * 24 * 7;

/**
 * Список диалогов. Данные дублируются в localStorage через `PersistQueryClientProvider`
 * (`shouldPersistChatSidebarQuery` → `chats.list`), см. `rootProvider.tsx`.
 */
export function useChatsList() {
	return useQuery({
		queryKey: chatQueryKeys.list(),
		queryFn: fetchChatsList,
		staleTime: staleTimeMs,
		gcTime: gcTimeMs,
		placeholderData: keepPreviousData,
		refetchOnWindowFocus: false,
	});
}
