import type { RefObject } from 'react';
import type { Message } from '@/entities/message/types/message.types';
import { formatDate } from '@/shared/lib/formatDate';
import { groupMessages } from '../model/groupMessages';
import { MessageItem } from './MessageItem';

type Props = {
	messages: Message[];
	chatId: string;
	containerRef: RefObject<HTMLDivElement | null>;
	endRef: RefObject<HTMLDivElement | null>;
	onScroll: () => void;
};

export function MessageList({ messages, containerRef, endRef, onScroll }: Props) {
	const groups = groupMessages(messages);

	return (
		<div
			ref={containerRef}
			onScroll={onScroll}
			className="flex flex-col gap-2 overflow-y-auto pb-1"
		>
			{groups.map(({ dateKey, messages: groupMsgs }) => (
				<div key={dateKey} className="flex flex-col">
					<div className="relative my-3 flex items-center justify-center select-none">
						<div className="absolute h-px w-full bg-gray-300" />
						<span className="relative bg-white px-3 text-xs text-gray-500">
							{formatDate(dateKey)}
						</span>
					</div>

					{groupMsgs.map((msg) => (
						<MessageItem key={msg.messageId} {...msg} />
					))}
				</div>
			))}

			<div ref={endRef} />
		</div>
	);
}
