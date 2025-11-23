import { memo, useCallback, useEffect, useRef } from 'react';
import { useUnit } from 'effector-react';
import { useSearch } from '@tanstack/react-router';

import { PinnedMessagesPanel } from '../../features/pin-message/ui/PinnedMessagesPanel';
import { PersonInfoPanel } from '../../features/view-person-info/ui/PersonInfoPanel';

import { $chatInfo, loadChatInfo } from '../../features/chat/model/chatInfo';
import { openPersonInfo } from '../../features/view-person-info/model/view-person-store';
import { checkEmptyChatRequested } from '../../features/chat/model/emptyChatManager';
import { ChatHeader, ChatMessages, EmptyChatState } from '../../entities';

interface ChatAreaProps {
  chatId?: string;
}


const ChatLoadingState = memo(() => (
	<div className="flex h-full items-center justify-center text-gray-500">
    Загрузка информации о чате...
	</div>
));

export const ChatArea = memo<ChatAreaProps>(({ chatId: propChatId }) => {
	const search = useSearch({ from: '/' });
	const chatId = propChatId || search.chatId;

	const chatInfo = useUnit($chatInfo);
	const loadInfo = useUnit(loadChatInfo);


	const hasUserInteractedRef = useRef(false);
	const previousChatIdRef = useRef<string | null>(null);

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
