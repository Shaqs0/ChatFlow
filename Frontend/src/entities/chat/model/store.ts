import { queryClient } from '@/app/providers/QueryClient';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';


export function chatsRefreshed() {
	void queryClient.invalidateQueries({ queryKey: chatQueryKeys.list() });
	void queryClient.invalidateQueries({ queryKey: [...chatQueryKeys.all, 'lastMessage'] });
	void queryClient.invalidateQueries({ queryKey: chatReadQueryKeys.all });
}

export function chatsRefreshedAfterOwnSend(chatId: string) {
	void queryClient.invalidateQueries({ queryKey: chatQueryKeys.list() });
	void queryClient.invalidateQueries({ queryKey: [...chatQueryKeys.all, 'lastMessage'] });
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
