import { MessageItem } from './MessageItem';
import type { Message } from '../types/message.types';
import type { RefObject } from 'react';

type Props = {
  messages: Message[];
  chatId: string;
  containerRef: RefObject<HTMLDivElement>;
  endRef: RefObject<HTMLDivElement>;
  onScroll: () => void;
};

export function MessageList({ messages, chatId, containerRef, endRef, onScroll }: Props) {
	return (
		<div
			ref={containerRef}
			onScroll={onScroll}
			className="flex flex-col-reverse gap-2 overflow-y-auto pb-1"
		>
			<div ref={endRef} />
			{messages.map((msg) => (
				<MessageItem key={msg.messageId} chatId={chatId} {...msg} />
			))}
		</div>
	);
}
