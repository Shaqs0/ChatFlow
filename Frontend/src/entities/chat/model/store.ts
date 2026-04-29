import { queryClient } from '@/app/providers/QueryClient';
import { chatQueryKeys } from '../api/chatQueryKeys';

/**
 * Сообщаем React Query, что список чатов на сервере мог измениться (WS, создание, удаление…).
 * Данные подтянутся в кэш без перезагрузки страницы.
 */
export function chatsRefreshed() {
	void queryClient.invalidateQueries({ queryKey: chatQueryKeys.list() });
	void queryClient.invalidateQueries({ queryKey: [...chatQueryKeys.all, 'lastMessage'] });
}
