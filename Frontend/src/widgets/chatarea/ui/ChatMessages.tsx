import { memo, type RefObject } from 'react';
import { SendMessageForm } from '@/features/send-message/ui/SendMessageForm';
import type { Message } from '@/entities/message/types/message.types';
import { MessageList } from '@/widgets/message';

interface ChatMessagesProps {
	chatId: string;
	messages: Message[];
	highlightedMessageId: string | null;
	containerRef: RefObject<HTMLDivElement | null>;
	endRef: RefObject<HTMLDivElement | null>;
	handleScroll: () => void;
	onUserInteraction: () => void;
	isGroupChat?: boolean;
	peerPersonId?: string | null;
	/** true — текущий чат секретный (E2E). Нужно для шифрования при отправке. */
	isSecret?: boolean;
	onJumpToMessage?: (messageId: string) => void;
}

export const ChatMessages = memo<ChatMessagesProps>(
	({
		chatId,
		messages,
		highlightedMessageId,
		containerRef,
		endRef,
		handleScroll,
		onUserInteraction,
		isGroupChat,
		peerPersonId,
		isSecret,
		onJumpToMessage,
	}) => {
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
							highlightedMessageId={highlightedMessageId}
							onJumpToMessage={onJumpToMessage}
						/>
					</div>
				</div>

				<div className="relative flex-shrink-0 border-t border-slate-200/70 bg-white/90 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm dark:border-slate-600/50 dark:bg-slate-950 sm:p-4 sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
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
