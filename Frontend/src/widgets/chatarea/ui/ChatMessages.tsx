import { memo } from 'react';
import { SendMessageForm } from '@/features/send-message/ui/SendMessageForm';
import { useChatMessages } from '@/entities/message/model/useChatMessages';
import { MessageList } from '@/widgets/message';

interface ChatMessagesProps {
	chatId: string;
	onUserInteraction: () => void;
	/** Только для групп: фон как в Telegram, личные чаты без изменений */
	isGroupChat?: boolean;
	/** Собеседник в личном чате — для проверки приватности DM */
	peerPersonId?: string | null;
}

export const ChatMessages = memo<ChatMessagesProps>(({ chatId, onUserInteraction, isGroupChat, peerPersonId }) => {
	const { messages, containerRef, endRef, handleScroll } = useChatMessages(chatId);

	return (
		<>
			<div
				className={`relative flex min-h-0 flex-1 flex-col p-2 sm:p-4 ${isGroupChat ? 'group-chat-tg-wallpaper' : ''}`}
			>
				<div
					className={
						isGroupChat
							? 'relative z-[1] flex min-h-0 min-w-0 flex-1 flex-col'
							: 'flex min-h-0 min-w-0 flex-1 flex-col'
					}
				>
					<MessageList
						messages={messages}
						containerRef={containerRef}
						endRef={endRef}
						chatId={chatId}
						isGroupChat={isGroupChat}
						onScroll={handleScroll}
					/>
				</div>
			</div>

			<div
				className={`relative flex-shrink-0 border-t p-2 backdrop-blur-sm sm:p-4 ${
					isGroupChat
						? 'border-[#c5d4e0]/80 bg-white/95 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] dark:border-slate-600/50 dark:bg-slate-900/95'
						: 'border-slate-200/70 bg-white/90 dark:border-slate-600/50 dark:bg-slate-900/90'
				}`}
			>
				<SendMessageForm
					chatId={chatId}
					onUserInteraction={onUserInteraction}
					isPrivateChat={!isGroupChat}
					peerPersonId={peerPersonId ?? null}
				/>
			</div>
		</>
	);
});


