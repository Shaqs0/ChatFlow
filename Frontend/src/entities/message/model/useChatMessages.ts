import { useEffect, useRef } from 'react';
import { useUnit } from 'effector-react';
import {
	$messages,
	$messagesLoading,
	setMessages,
	prependMessages,
	setMessagesLoading,
} from './store';
import { fetchMessagesFx } from './fetchMessagesFx';

const LIMIT = 30;

export function useChatMessages(chatId?: string) {
	const [messages, loading] = useUnit([$messages, $messagesLoading]);
	const offsetRef = useRef(0);
	const totalCountRef = useRef<number | null>(null);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const endRef = useRef<HTMLDivElement | null>(null);

	const loadMessages = async (newOffset: number, replace = false) => {
		if (!chatId || loading) return;

		setMessagesLoading(true);

		try {
			const res = await fetchMessagesFx({ chatId, limit: LIMIT, offset: newOffset });
			const normalized = res.messages.map((msg: any) => ({
				messageId: msg.messageId,
				chatId: msg.chatId,
				text: msg.text,
				senderId: msg.senderId ?? msg.ownerId,
				created: msg.created,
				pending: false,
				error: false,
			}));

			totalCountRef.current = res.pagination.totalCount;

			if (replace) {
				setMessages(normalized);
				endRef.current?.scrollIntoView({ behavior: 'smooth' });
			} else {
				prependMessages(normalized);
			}

			offsetRef.current = newOffset + normalized.length;
		} finally {
			setMessagesLoading(false);
		}
	};

	const handleScroll = () => {
		const container = containerRef.current;
		if (!container || loading) return;

		if (container.scrollTop < 100 && (!totalCountRef.current || messages.length < totalCountRef.current)) {
			const prevHeight = container.scrollHeight;
			loadMessages(offsetRef.current, false).then(() => {
				const newHeight = container.scrollHeight;
				container.scrollTop = newHeight - prevHeight;
			});
		}
	};

	useEffect(() => {
		if (!chatId) return;
		setMessages([]);
		offsetRef.current = 0;
		totalCountRef.current = null;
		loadMessages(0, true);
	}, [chatId]);

	return { messages, loading, containerRef, endRef, handleScroll, scrollToBottom: () => endRef.current?.scrollIntoView({ behavior: 'smooth' }) };
}
