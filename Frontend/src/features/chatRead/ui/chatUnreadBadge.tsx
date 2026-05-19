import { useQuery } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { fetchChatUnreadCount } from '@/entities/api/chatRead';
import { fetchChatLastMessage } from '@/entities/chat/api/fetchChatLastMessage';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';
import { $auth } from '@/features/auth/model/auth';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';

type Props = {
	chatId: string;
};

/** Непрочитанные: для группы не показываем счётчик, если последнее сообщение своё (как в Telegram). */
async function fetchUnreadForSidebar(chatId: string): Promise<number> {
	const me = $auth.getState()?.personId ?? '';
	const n = await fetchChatUnreadCount(chatId);
	if (n <= 0 || !me) return n;
	const last = await fetchChatLastMessage(chatId);
	if (last?.senderId === me) return 0;
	return n;
}

export function ChatUnreadBadge({ chatId }: Props) {
	const search = useRouterState({ select: (s) => s.location.search });
	const activeChatId = getChatIdFromSearch(search);

	const { data } = useQuery({
		queryKey: chatReadQueryKeys.unread(chatId),
		queryFn: () => fetchUnreadForSidebar(chatId),
		staleTime: 12_000,
	});

	const count = data ?? 0;
	const active = (activeChatId ?? '').trim();
	const row = chatId.trim();
	if (active.length > 0 && active === row) return null;
	if (count <= 0) return null;

	return (
		<span
			className="pointer-events-none absolute right-12 top-1/2 z-10 min-w-[1.125rem] -translate-y-1/2 rounded-full bg-sky-500 px-1 py-0.5 text-center text-[10px] font-bold leading-tight text-white shadow-sm dark:bg-sky-600 md:right-2"
			aria-label={String(count)}
		>
			{count > 99 ? '99+' : count}
		</span>
	);
}

/** @deprecated используйте ChatUnreadBadge */
export const GroupChatUnreadBadge = ChatUnreadBadge;
