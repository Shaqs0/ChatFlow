import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useUnit } from 'effector-react';
import { $chatInfo, loadChatInfo } from '../../../features/index';
import { checkEmptyChatRequested } from '../../../features/index';
import { $chats } from '@/entities/chat/model/store';
import { isGroupChatListItem } from '@/entities/chat/model/chatList.types';

interface UseChatStateReturn {
	chatInfo: ReturnType<typeof $chatInfo.getState>;
	hasUserInteracted: boolean;
	handleUserInteraction: () => void;
	loadChatInfo: (chatId: string) => void;
}

export function useChatState(chatId?: string): UseChatStateReturn {
	const chatInfo = useUnit($chatInfo);
	const chats = useUnit($chats);
	const loadInfo = useUnit(loadChatInfo);

	const isGroup = useMemo(() => {
		const c = chats.find((x) => x.chatId === chatId);
		return c ? isGroupChatListItem(c) : false;
	}, [chats, chatId]);

	const [hasUserInteracted, setHasUserInteracted] = useState(false);
	const previousChatIdRef = useRef<string | undefined>(undefined);

	const handleUserInteraction = useCallback(() => {
		setHasUserInteracted(true);
	}, []);

	useEffect(() => {
		if (chatId) {
			loadInfo({ chatId, isGroup });
		}
	}, [chatId, isGroup, loadInfo]);

	useEffect(() => {
		if (chatId !== previousChatIdRef.current) {
			setHasUserInteracted(false);
			previousChatIdRef.current = chatId;
		}
	}, [chatId]);

	useEffect(() => {
		return () => {
			if (previousChatIdRef.current && !hasUserInteracted) {
				checkEmptyChatRequested({ chatId: previousChatIdRef.current });
			}
		};
	}, [hasUserInteracted]);

	return {
		chatInfo,
		hasUserInteracted,
		handleUserInteraction,
		loadChatInfo: loadInfo,
	};
}
