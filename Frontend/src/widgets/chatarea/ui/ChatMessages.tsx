import { memo } from 'react';
import { SendMessageForm } from '@/features/send-message/ui/SendMessageForm';
import { useChatMessages } from '@/entities/message/model/useChatMessages';
import { MessageList } from '@/widgets/message';

interface ChatMessagesProps {
	chatId: string;
	onUserInteraction: () => void;
	isGroupChat?: boolean;
	peerPersonId?: string | null;
	/** true — текущий чат секретный (E2E). Нужно для шифрования при отправке. */
	isSecret?: boolean;
}

export const ChatMessages = memo<ChatMessagesProps>(
	({ chatId, onUserInteraction, isGroupChat, peerPersonId, isSecret }) => {
		const { messages, containerRef, endRef, handleScroll } = useChatMessages(chatId);

		return (
			<>
				<div className="relative flex min-h-0 flex-1 flex-col p-2 sm:p-4">
					<div className="flex min-h-0 min-w-0 flex-1 flex-col">
						<MessageList
							messages={messages}
							containerRef={containerRef}
							endRef={endRef}
							chatId={chatId}
							isGroupChat={isGroupChat}
							isSecretChat={!!isSecret}
							onScroll={handleScroll}
						/>
					</div>
				</div>

				<div className="relative flex-shrink-0 border-t border-slate-200/70 bg-white/90 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm dark:border-slate-600/50 dark:bg-slate-900/90 sm:p-4 sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
					<SendMessageForm
						chatId={chatId}
						onUserInteraction={onUserInteraction}
						isPrivateChat={!isGroupChat}
						peerPersonId={peerPersonId ?? null}
						isSecret={!!isSecret}
					/>
				</div>
			</>
		);
	},
);
