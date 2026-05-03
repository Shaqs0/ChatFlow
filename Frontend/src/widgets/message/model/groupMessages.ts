import type { Message } from '@/entities/message/types/message.types';
import { messengerDateKey } from '@/shared/lib/messengerTime';

export type MessageGroup = {
	dateKey: string;
	messages: Message[];
};

export function groupMessages(messages: Message[]): MessageGroup[] {
	const grouped = messages.reduce<Record<string, Message[]>>((acc, msg) => {
		const dateKey = messengerDateKey(msg.created!);
		if (!acc[dateKey]) acc[dateKey] = [];
		acc[dateKey].push(msg);
		return acc;
	}, {});

	return Object.keys(grouped)
		.sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
		.map((dateKey) => ({
			dateKey,
			messages: [...grouped[dateKey]].sort(
				(a, b) => new Date(a.created!).getTime() - new Date(b.created!).getTime(),
			),
		}));
}
