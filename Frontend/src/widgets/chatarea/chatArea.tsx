import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useUnit } from 'effector-react';
import { PinnedMessagesPanel } from '@/features/pinMessage/ui/pinnedMessagesPanel';
import { useChatInfoQuery } from '@/features/chat/model/useChatInfoQuery';
import { checkEmptyChatRequested } from '@/features/chat/model/emptyChatManager';
import { openPersonInfo } from '@/features/viewPersonInfo/model/viewPersonStore';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';
import { useChatsList } from '@/entities/chat/model/useChatsList';
import { isGroupChatListItem } from '@/entities/chat/model/chatList.types';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';
import { GroupSettingsPanel } from '@/features/groupSettings';
import { ForwardChatModal } from '@/features/forwardMessage/ui/forwardChatModal';
import { SecretChatLockOverlay } from '@/features/secretChatUnlock';
import { $privateKeyUnlocked } from '@/entities/crypto/keyVault';
import { $sessionIdentity } from '@/entities/session/model';
import { ChatHeader } from './ui/chatHeader';
import { ChatMessages } from './ui/chatMessages';
import { ChatLoadingState, EmptyChatState } from './ui/chatStates';
import { useChatMessages } from '@/entities/message/model/useChatMessages';
import { useChatMessageSearch } from './model/useChatMessageSearch';

interface ChatAreaProps {
	chatId?: string;
}

export const ChatArea = memo<ChatAreaProps>(({ chatId: propChatId }) => {
	const routeSearch = useRouterState({ select: (state) => state.location.search });
	const chatId = propChatId || getChatIdFromSearch(routeSearch);

	const hm = useChatMessages(chatId);
	const messageSearch = useChatMessageSearch({
		chatId,
		messages: hm.messages,
		scrollToMessageId: hm.scrollToMessageId,
		loadOlderChunk: hm.loadOlderChunk,
		paginationTotal: hm.paginationTotal,
		loadingMessages: hm.loading,
	});

	const { data: chats = [] } = useChatsList();
	const isGroup = useMemo(() => {
		const c = chats.find((x) => x.chatId === chatId);
		return c ? isGroupChatListItem(c) : false;
	}, [chats, chatId]);

	const { data: chatInfoResult, refetch: refetchChatInfo } = useChatInfoQuery({ chatId, isGroup });

	const rawChatInfo = chatInfoResult?.chatInfo ?? null;
	const infoMatchesChat = rawChatInfo != null && rawChatInfo.chatId === chatId;
	const chatInfo = infoMatchesChat ? rawChatInfo : null;
	const groupDetails = infoMatchesChat ? (chatInfoResult?.groupDetails ?? null) : null;

	const queryClient = useQueryClient();

	useEffect(() => {
		if (!chatId || chatInfo?.type !== 'group') return;
		void queryClient.invalidateQueries({ queryKey: chatReadQueryKeys.unread(chatId) });
	}, [chatId, chatInfo?.type, queryClient]);

	const [groupPanelOpen, setGroupPanelOpen] = useState(false);

	const hasUserInteractedRef = useRef(false);
	const previousChatIdRef = useRef<string | undefined>(undefined);

	const handlePersonClick = useCallback((personId: string) => {
		openPersonInfo(personId);
	}, []);

	const handleUserInteraction = useCallback(() => {
		hasUserInteractedRef.current = true;
	}, []);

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

	const [privateKeyUnlocked, sessionIdentity] = useUnit([$privateKeyUnlocked, $sessionIdentity]);

	if (!chatId) return <EmptyChatState />;
	if (!chatInfo) return <ChatLoadingState />;

	const showSecretLock = chatInfo.secret && !privateKeyUnlocked;

	return (
		<div className="relative flex h-full min-h-0 w-full min-w-0 flex-col bg-slate-50 dark:bg-slate-950">
			<div className="relative z-40 shrink-0">
				<ChatHeader
					chatInfo={chatInfo}
					onPersonClick={handlePersonClick}
					onOpenGroupSettings={
						chatInfo.type === 'group' ? () => setGroupPanelOpen(true) : undefined
					}
					messageSearch={messageSearch}
				/>
			</div>

			<PinnedMessagesPanel
				chatId={chatId}
				isSecretChat={chatInfo.secret}
				privateKeyUnlocked={privateKeyUnlocked}
				deviceId={sessionIdentity?.deviceId}
			/>

			<ChatMessages
				chatId={chatId}
				messages={hm.messages}
				highlightedMessageId={messageSearch.highlightedMessageId}
				containerRef={hm.containerRef}
				endRef={hm.endRef}
				handleScroll={hm.handleScroll}
				onUserInteraction={handleUserInteraction}
				isGroupChat={chatInfo.type === 'group'}
				peerPersonId={chatInfo.type === 'private' ? chatInfo.personId : null}
				isSecret={chatInfo.secret}
				onJumpToMessage={hm.scrollToMessageId}
			/>

			{showSecretLock && <SecretChatLockOverlay />}

			{chatInfo.type === 'group' && (
				<GroupSettingsPanel
					chatId={chatId}
					details={groupDetails}
					isOpen={groupPanelOpen}
					onClose={() => setGroupPanelOpen(false)}
					onChatInfoRefresh={refetchChatInfo}
				/>
			)}

			<ForwardChatModal />
		</div>
	);
});
