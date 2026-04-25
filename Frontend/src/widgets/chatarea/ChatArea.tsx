import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useUnit } from 'effector-react';
import { useRouterState } from '@tanstack/react-router';
import { PinnedMessagesPanel } from '@/features/pin-message/ui/PinnedMessagesPanel';
import { PersonInfoPanel } from '@/features/view-person-info/ui/PersonInfoPanel';
import { $chatInfo, $groupDetails, loadChatInfo } from '@/features/chat/model/chatInfo';
import { checkEmptyChatRequested } from '@/features/chat/model/emptyChatManager';
import { openPersonInfo } from '@/features/view-person-info/model/view-person-store';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';
import { $chats } from '@/entities/chat/model/store';
import { isGroupChatListItem } from '@/entities/chat/model/chatList.types';
import { GroupSettingsPanel } from '@/features/group-settings/ui/GroupSettingsPanel';
import { ChatHeader } from './ui/ChatHeader';
import { ChatMessages } from './ui/ChatMessages';
import { ChatLoadingState, EmptyChatState } from './ui/ChatStates';

interface ChatAreaProps {
	chatId?: string;
}

export const ChatArea = memo<ChatAreaProps>(({ chatId: propChatId }) => {
	const search = useRouterState({ select: (state) => state.location.search });
	const chatId = propChatId || getChatIdFromSearch(search);

	const chatInfo = useUnit($chatInfo);
	const groupDetails = useUnit($groupDetails);
	const chats = useUnit($chats);
	const loadInfo = useUnit(loadChatInfo);
	const [groupPanelOpen, setGroupPanelOpen] = useState(false);

	const isGroup = useMemo(() => {
		const c = chats.find((x) => x.chatId === chatId);
		return c ? isGroupChatListItem(c) : false;
	}, [chats, chatId]);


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
			loadInfo({ chatId, isGroup });
		}
	}, [chatId, isGroup, loadInfo]);

	useEffect(() => {
		setGroupPanelOpen(false);
	}, [chatId]);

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
		<div className="relative flex h-full min-h-0 w-full min-w-0 flex-col bg-slate-50 dark:bg-slate-950">
			<ChatHeader
				chatInfo={chatInfo}
				onPersonClick={handlePersonClick}
				onOpenGroupSettings={
					chatInfo.type === 'group' ? () => setGroupPanelOpen(true) : undefined
				}
			/>

			<PinnedMessagesPanel chatId={chatId} />

			<ChatMessages
				chatId={chatId}
				onUserInteraction={handleUserInteraction}
				isGroupChat={chatInfo.type === 'group'}
			/>

			<PersonInfoPanel />

			{chatInfo.type === 'group' && (
				<GroupSettingsPanel
					chatId={chatId}
					details={groupDetails}
					isOpen={groupPanelOpen}
					onClose={() => setGroupPanelOpen(false)}
				/>
			)}
		</div>
	);
});

