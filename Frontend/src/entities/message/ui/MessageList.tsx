import { MessageItem } from './MessageItem';
import type { Message } from '../types/message.types';
import type { RefObject } from 'react';

type Props = {
	messages: Message[];
	containerRef: RefObject<HTMLDivElement>;
	endRef: RefObject<HTMLDivElement>;
	onScroll: () => void;
};

export function MessageList({ messages, containerRef, endRef, onScroll }: Props) {
	return (
		<div
			ref={containerRef}
			className="flex h-[87.5vh] flex-col-reverse space-y-2 overflow-y-auto"
			onScroll={onScroll}
		>
			{messages.map(msg => <MessageItem key={msg.messageId} {...msg} />)}
			<div ref={endRef} />
		</div>
	);
}
