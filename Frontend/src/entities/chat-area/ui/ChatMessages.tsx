import { memo } from 'react';
import { MessageList, useChatMessages } from '../../message';
import { SendMessageForm } from '../../../features';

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

			<div className="relative flex-shrink-0 border-t bg-white p-4">
				<SendMessageForm
					chatId={chatId}
					onUserInteraction={onUserInteraction}
				/>
			</div>
		</>
	);
});