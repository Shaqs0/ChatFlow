import { memo, useCallback, useEffect, useRef } from 'react';
import { useUnit } from 'effector-react';
import { useSearch } from '@tanstack/react-router';
import { SendMessageForm } from '../../features/send-message/ui/SendMessageForm';
import { PinnedMessagesPanel } from '../../features/pin-message/ui/PinnedMessagesPanel';
import { PersonInfoPanel } from '../../features/view-person-info/ui/PersonInfoPanel';

import { $chatInfo, loadChatInfo } from '../../features/chat/model/chatInfo';
import { openPersonInfo } from '../../features/view-person-info/model/view-person-store';
import { checkEmptyChatRequested } from '../../features/chat/model/emptyChatManager';

import type { ChatInfo } from '../../features/chat/types/chat.types';
import { useChatMessages } from '@/entities/message/model/useChatMessages';
import { MessageList } from '@/entities/message/ui/MessageList';

interface ChatAreaProps {
	chatId?: string;
}

interface ChatHeaderProps {
	chatInfo: ChatInfo;
	onPersonClick: (personId: string) => void;
}

interface ChatMessagesProps {
	chatId: string;
	onUserInteraction: () => void;
}

const ChatHeader = memo<ChatHeaderProps>(({ chatInfo, onPersonClick }) => {
	const handlePersonClick = useCallback(() => {
		onPersonClick(chatInfo.personId);
	}, [chatInfo.personId, onPersonClick]);

	return (
		<div className="flex-shrink-0 border-b bg-gray-50 p-4">
			<div
				className="flex cursor-pointer items-center gap-2"
				onClick={handlePersonClick}
			>
				{chatInfo.imageUrl && (
					<img
						src={chatInfo.imageUrl}
						alt={chatInfo.title}
						className="h-10 w-10 rounded-full object-cover"
					/>
				)}
				<h2 className="text-lg font-semibold">{chatInfo.title}</h2>
			</div>
		</div>
	);
});

ChatHeader.displayName = 'ChatHeader';

const ChatMessages = memo<ChatMessagesProps>(({ chatId, onUserInteraction }) => {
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
					onUserInteraction={onUserInteraction}
				/>
			</div>
		</>
	);
});

ChatMessages.displayName = 'ChatMessages';

const EmptyChatState = memo(() => (
	<div className="flex h-full items-center justify-center text-gray-500">
		Выберите чат
	</div>
));
EmptyChatState.displayName = 'EmptyChatState';

const ChatLoadingState = memo(() => (
	<div className="flex h-full items-center justify-center text-gray-500">
		Загрузка информации о чате...
	</div>
));
ChatLoadingState.displayName = 'ChatLoadingState';

export const ChatArea = memo<ChatAreaProps>(({ chatId: propChatId }) => {
	const search = useSearch({ from: '/' });
	const chatId = propChatId || (search as { chatId?: string }).chatId;

	const chatInfo = useUnit($chatInfo);
	const loadInfo = useUnit(loadChatInfo);


	const hasUserInteractedRef = useRef(false);
	const previousChatIdRef = useRef<string | undefined>(undefined);

	const handlePersonClick = useCallback((personId: string) => {
		openPersonInfo(personId);
	}, []);

	const handleUserInteraction = useCallback(() => {
		hasUserInteractedRef.current = true;
	}, []);

	useEffect(() => {
		if (chatId) {
			loadInfo(chatId);
		}
	}, [chatId, loadInfo]);

	useEffect(() => {
		const previousChatId = previousChatIdRef.current;

		if (chatId !== previousChatId) {
			if (previousChatId && !hasUserInteractedRef.current) {
				setTimeout(() => {
					checkEmptyChatRequested({ chatId: previousChatId });
				}, 100);
			}

			hasUserInteractedRef.current = false;
			previousChatIdRef.current = chatId;
		}
	}, [chatId]);

	useEffect(() => {
		return () => {
			if (previousChatIdRef.current && !hasUserInteractedRef.current) {
				checkEmptyChatRequested({ chatId: previousChatIdRef.current });
			}
		};
	}, []);

	if (!chatId) return <EmptyChatState />;
	if (!chatInfo) return <ChatLoadingState />;

	return (
		<div className="relative flex h-screen flex-col">
			<ChatHeader chatInfo={chatInfo} onPersonClick={handlePersonClick} />

			<PinnedMessagesPanel chatId={chatId} />

			<ChatMessages chatId={chatId} onUserInteraction={handleUserInteraction} />

			<PersonInfoPanel />
		</div>
	);
});

ChatArea.displayName = 'ChatArea';
