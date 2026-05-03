import { useQuery } from '@tanstack/react-query';
import { fetchChatUnreadCount } from '@/entities/api/chatRead';
import { fetchChatLastMessage } from '@/entities/chat/api/fetchChatLastMessage';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';
import { $auth } from '@/features/auth/model/auth';

type Props = {
	chatId: string;
};

async function fetchGroupUnreadForBadge(chatId: string): Promise<number> {
	const me = $auth.getState()?.personId ?? '';
	const n = await fetchChatUnreadCount(chatId);
	if (n <= 0 || !me) return n;
	const last = await fetchChatLastMessage(chatId);
	/** Частый бэкенд-баг: своё последнее сообщение попадает в непрочитанные. */
	if (last?.senderId === me && n === 1) return 0;
	return n;
}

/** Бейдж непрочитанных только для групповых чатов (родитель решает, показывать ли). */
export function GroupChatUnreadBadge({ chatId }: Props) {
	const { data } = useQuery({
		queryKey: chatReadQueryKeys.unread(chatId),
		queryFn: () => fetchGroupUnreadForBadge(chatId),
		staleTime: 12_000,
	});

	const count = data ?? 0;
	if (count <= 0) return null;

	return (
		<span
			className="pointer-events-none absolute right-2 top-1/2 z-10 min-w-[1.125rem] -translate-y-1/2 rounded-full bg-sky-500 px-1 py-0.5 text-center text-[10px] font-bold leading-tight text-white shadow-sm dark:bg-sky-600"
			aria-label={String(count)}
		>
			{count > 99 ? '99+' : count}
		</span>
	);
}
