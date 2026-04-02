import { useCallback, useEffect, useRef } from 'react';
import { useUnit } from 'effector-react';
import {
	$messages,
	$messagesLoading,
	setMessages,
	prependMessages,
	setMessagesLoading,
} from './store';
import { fetchMessagesFx } from './fetchMessagesFx';
import { normalizeMessage } from './normalizeMessage';

const LIMIT = 30;

interface UseChatMessagesReturn {
  messages: ReturnType<typeof $messages.getState>;
  loading: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  endRef: React.RefObject<HTMLDivElement | null>;
  handleScroll: () => void;
  scrollToBottom: () => void;
}

export function useChatMessages(chatId?: string): UseChatMessagesReturn {
	const [messages, loading] = useUnit([$messages, $messagesLoading]);
  
	const offsetRef = useRef(0);
	const totalCountRef = useRef<number | null>(null);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const endRef = useRef<HTMLDivElement | null>(null);

	const scrollToBottom = useCallback(() => {
		endRef.current?.scrollIntoView({ behavior: 'smooth' });
	}, []);

	const loadMessages = useCallback(async (newOffset: number, replace = false) => {
		if (!chatId || loading) return;

		setMessagesLoading(true);
		try {
			const res = await fetchMessagesFx({ chatId, limit: LIMIT, offset: newOffset });

			const normalized = res.messages.map((msg) => ({
				...normalizeMessage(msg),
				pending: false,
				error: false,
			}));

			totalCountRef.current = res.pagination.totalCount;

			if (replace) {
				const currentMessages = $messages.getState();
				const tempMessages = currentMessages.filter(msg => msg.pending);
				setMessages([...normalized, ...tempMessages]);
				scrollToBottom();
			} else {
				prependMessages(normalized);
			}

			offsetRef.current = newOffset + normalized.length;
		} finally {
			setMessagesLoading(false);
		}
	}, [chatId, loading, scrollToBottom]);

	const handleScroll = useCallback(() => {
		const container = containerRef.current;
		if (!container || loading) return;

		if (
			container.scrollTop < 100 &&
      (!totalCountRef.current || messages.length < totalCountRef.current)
		) {
			const prevHeight = container.scrollHeight;
			loadMessages(offsetRef.current, false).then(() => {
				const newHeight = container.scrollHeight;
				container.scrollTop = newHeight - prevHeight;
			});
		}
	}, [loading, messages.length]);

	useEffect(() => {
		if (!chatId) return;
    
		const currentMessages = $messages.getState();
		const tempMessages = currentMessages.filter(msg => msg.pending);
		setMessages(tempMessages);
		offsetRef.current = 0;
		totalCountRef.current = null;
		loadMessages(0, true);
	}, [chatId]);

	return {
		messages,
		loading,
		containerRef,
		endRef,
		handleScroll,
		scrollToBottom,
	};
}
