import { queryClient } from '@/app/providers/QueryClient';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';

/** Принудительно подтянуть превью последнего сообщения в сайдбаре (общий queryKey для списка и сортировки). */
export function refreshSidebarLastMessage(chatId: string) {
	void queryClient.refetchQueries({ queryKey: chatQueryKeys.lastMessage(chatId) });
}

/**
 * После события сообщения по WS: превью + непрочитанные для этого чата.
 * Не инвалидируем весь список чатов — порядок сортировки берётся из lastMessage по каждому chatId.
 */
export function refreshSidebarForChat(chatId: string) {
	refreshSidebarLastMessage(chatId);
	void queryClient.invalidateQueries({ queryKey: chatReadQueryKeys.unread(chatId) });
}

export function chatsRefreshed() {
	void queryClient.invalidateQueries({ queryKey: chatQueryKeys.list() });
	void queryClient.invalidateQueries({
		predicate: (q) => {
			const k = q.queryKey;
			return Array.isArray(k) && k[0] === chatQueryKeys.all[0] && k[1] === 'lastMessage';
		},
	});
	void queryClient.invalidateQueries({ queryKey: chatReadQueryKeys.all });
}

export function chatsRefreshedAfterOwnSend(chatId: string) {
	refreshSidebarLastMessage(chatId);
	queryClient.setQueryData(chatReadQueryKeys.unread(chatId), 0);
	void queryClient.invalidateQueries({
		predicate: (query) => {
			const k = query.queryKey;
			if (!Array.isArray(k) || k[0] !== chatReadQueryKeys.all[0]) return false;
			if (k[1] === 'unread' && k[2] === chatId) return false;
			return true;
		},
	});
}
