import { memo } from 'react';
import { SendMessageForm } from '@/features/send-message/ui/SendMessageForm';
import { useChatMessages } from '@/entities/message/model/useChatMessages';
import { MessageList } from '@/entities/message/ui/MessageList';

interface ChatMessagesProps {
	chatId: string;
	onUserInteraction: () => void;
}

export const ChatMessages = memo<ChatMessagesProps>(({ chatId, onUserInteraction }) => {
	const { messages, containerRef, endRef, handleScroll } = useChatMessages(chatId);

	return (
		<>
			<div className="flex flex-1 flex-col-reverse overflow-y-auto p-4">
				<MessageList
					messages={messages}
					containerRef={containerRef}
					endRef={endRef}
					chatId={chatId}
					onScroll={handleScroll}
				/>
			</div>

			<div className="relative flex-shrink-0 border-t border-slate-200/70 bg-white/90 p-4 backdrop-blur-sm">
				<SendMessageForm onUserInteraction={onUserInteraction} />
			</div>
		</>
	);
});


