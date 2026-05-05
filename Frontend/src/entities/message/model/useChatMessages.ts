import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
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
import { decryptMessages } from '@/entities/crypto/decryptMessages';
import { $privateKeyUnlocked } from '@/entities/crypto/keyVault';
import { $auth } from '@/features/auth/model/auth';

const LIMIT = 30;

const NEAR_BOTTOM_PX = 160;

interface UseChatMessagesReturn {
  messages: ReturnType<typeof $messages.getState>;
  loading: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  endRef: React.RefObject<HTMLDivElement | null>;
  handleScroll: () => void;
  scrollToBottom: () => void;
}

export function useChatMessages(chatId?: string): UseChatMessagesReturn {
	const [messages, loading, privateKeyUnlocked, auth] = useUnit([
		$messages,
		$messagesLoading,
		$privateKeyUnlocked,
		$auth,
	]);

	const chatMessages = useMemo(
		() => (chatId ? messages.filter((m) => m.chatId === chatId) : messages),
		[messages, chatId],
	);

	const myDeviceId = auth?.deviceId ?? '';

	const offsetRef = useRef(0);
	const totalCountRef = useRef<number | null>(null);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const endRef = useRef<HTMLDivElement | null>(null);
	const nearBottomRef = useRef(true);

	const updateNearBottom = useCallback(() => {
		const el = containerRef.current;
		if (!el) return;
		const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
		nearBottomRef.current = dist <= NEAR_BOTTOM_PX;
	}, []);

	const scrollToBottom = useCallback(() => {
		endRef.current?.scrollIntoView({ behavior: 'smooth' });
	}, []);

	const stickScrollTrigger = useMemo(() => {
		if (chatMessages.length === 0) return '';
		const m0 = chatMessages[0];
		return `${chatMessages.length}:${m0.messageId}:${m0.updated ?? m0.created ?? ''}:${m0.pending ? 1 : 0}`;
	}, [chatMessages]);

	const loadMessages = useCallback(
		async (newOffset: number, replace = false) => {
			if (!chatId || loading) return;

			setMessagesLoading(true);
			try {
				const res = await fetchMessagesFx({ chatId, limit: LIMIT, offset: newOffset });

				const normalized = res.messages.map((msg) => ({
					...normalizeMessage(msg),
					pending: false,
					error: false,
				}));

				/**
				 * Если приватный ключ разблокирован — пробуем расшифровать E2E-сообщения.
				 * Иначе оставляем как есть; после ввода пароля сработает refetch ниже.
				 */
				const decrypted = privateKeyUnlocked && myDeviceId
					? await decryptMessages(normalized, myDeviceId)
					: normalized;

				totalCountRef.current = res.pagination.totalCount;

				if (replace) {
					const currentMessages = $messages.getState();
					const tempMessages = currentMessages.filter((msg) => msg.pending);
					setMessages([...decrypted, ...tempMessages]);
					nearBottomRef.current = true;
				} else {
					prependMessages(decrypted);
				}

				offsetRef.current = newOffset + decrypted.length;
			} finally {
				setMessagesLoading(false);
			}
		},
		[chatId, loading, privateKeyUnlocked, myDeviceId],
	);

	const handleScroll = useCallback(() => {
		updateNearBottom();
		const container = containerRef.current;
		if (!container || loading) return;

		if (
			container.scrollTop < 100 &&
      (!totalCountRef.current || chatMessages.length < totalCountRef.current)
		) {
			const prevHeight = container.scrollHeight;
			loadMessages(offsetRef.current, false).then(() => {
				const newHeight = container.scrollHeight;
				container.scrollTop = newHeight - prevHeight;
			});
		}
	}, [loading, chatMessages.length, loadMessages, updateNearBottom]);

	useLayoutEffect(() => {
		if (!chatId || chatMessages.length === 0) return;
		if (!nearBottomRef.current) return;
		endRef.current?.scrollIntoView({ block: 'end', behavior: 'auto' });
	}, [chatId, chatMessages.length, stickScrollTrigger]);

	useEffect(() => {
		if (!chatId) return;

		nearBottomRef.current = true;

		const currentMessages = $messages.getState();
		const tempMessages = currentMessages.filter(msg => msg.pending);
		setMessages(tempMessages);
		offsetRef.current = 0;
		totalCountRef.current = null;
		loadMessages(0, true);
	}, [chatId]);

	/**
	 * После разблокировки приватного ключа подтягиваем сообщения снова,
	 * чтобы заменить ciphertext/маркер на расшифрованный текст.
	 */
	useEffect(() => {
		if (!chatId) return;
		if (!privateKeyUnlocked) return;
		offsetRef.current = 0;
		totalCountRef.current = null;
		loadMessages(0, true);
	}, [privateKeyUnlocked, chatId]);

	return {
		messages: chatMessages,
		loading,
		containerRef,
		endRef,
		handleScroll,
		scrollToBottom,
	};
}
