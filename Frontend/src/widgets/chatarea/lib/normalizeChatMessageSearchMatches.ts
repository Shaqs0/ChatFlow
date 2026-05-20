import type { Message } from '@/entities/message/types/message.types';

export function normalizeChatMessageSearchMatches(
	chatId: string | undefined,
	messages: Message[],
	query: string,
): Message[] {
	const q = query.trim().toLowerCase();
	if (!q || !chatId) return [];
	return messages
		.filter(
			(m) =>
				m.chatId === chatId &&
				!m.serviceMessage &&
				!m.pending &&
				Boolean(m.text?.trim()) &&
				m.text.toLowerCase().includes(q),
		)
		.sort((a, b) => new Date(a.created ?? 0).getTime() - new Date(b.created ?? 0).getTime());
}
