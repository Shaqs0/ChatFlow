import { useCallback, useEffect, useRef, useState } from 'react';
import { useUnit } from 'effector-react';
import { $chatInfo, loadChatInfo } from '../../../features/index';
import { checkEmptyChatRequested } from '../../../features/index';

interface UseChatStateReturn {
	chatInfo: ReturnType<typeof $chatInfo.getState>;
	hasUserInteracted: boolean;
	handleUserInteraction: () => void;
	loadChatInfo: (chatId: string) => void;
}

export function useChatState(chatId?: string): UseChatStateReturn {
	const chatInfo = useUnit($chatInfo);
	const loadInfo = useUnit(loadChatInfo);

	const [hasUserInteracted, setHasUserInteracted] = useState(false);
	const previousChatIdRef = useRef<string | undefined>(undefined);

	const handleUserInteraction = useCallback(() => {
		setHasUserInteracted(true);
	}, []);

	useEffect(() => {
		if (chatId) {
			loadInfo(chatId);
		}
	}, [chatId, loadInfo]);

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
