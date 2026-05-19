import { useQuery } from '@tanstack/react-query';
import { fetchMessageReadRecipients, type MessageReadViewer } from '@/entities/api/chatRead';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';

type Options = {
	enabled?: boolean;
};

export function useMessageReadListQuery(
	chatId: string | null | undefined,
	messageId: string | null | undefined,
	options?: Options,
) {
	const enabled = Boolean(chatId && messageId && (options?.enabled ?? true));

	return useQuery<MessageReadViewer[]>({
		queryKey: chatId && messageId ? chatReadQueryKeys.readList(chatId, messageId) : ['chatRead', 'readList', 'off'],
		queryFn: () => fetchMessageReadRecipients(chatId as string, messageId as string),
		enabled,
		staleTime: 15_000,
		retry: false,
	});
}
