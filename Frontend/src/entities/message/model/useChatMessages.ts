import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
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
import { $sessionIdentity } from '@/entities/session/model';
import { queryClient } from '@/shared/api/queryClient';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';
import { postMarkMessageRead } from '@/entities/api/chatRead';
import type { Message } from '@/entities/message/types/message.types';
import { refreshSidebarLastMessage } from '@/entities/chat/model/store';

const LIMIT = 30;

/** После fetch offset=0 не теряем сообщения, уже пришедшие по WS, пока ответ API ещё без них. */
function mergeFetchedMessagesWithExistingForChat(
	chatId: string,
	decrypted: Message[],
	currentMessages: Message[],
): Message[] {
	const pendingAll = currentMessages.filter((m) => m.pending);
	const others = currentMessages.filter((m) => m.chatId !== chatId && !m.pending);
	const currentExisting = currentMessages.filter((m) => m.chatId === chatId && !m.pending);
	const byId = new Map<string, Message>();
	for (const m of decrypted) byId.set(m.messageId, m);
	for (const m of currentExisting) {
		if (!byId.has(m.messageId)) byId.set(m.messageId, m);
	}
	const mergedCurrent = [...byId.values()].sort(
		(a, b) => new Date(b.created ?? 0).getTime() - new Date(a.created ?? 0).getTime(),
	);
	return [...mergedCurrent, ...others, ...pendingAll];
}

const NEAR_BOTTOM_PX = 160;

interface UseChatMessagesReturn {
	messages: ReturnType<typeof $messages.getState>;
	loading: boolean;
	containerRef: RefObject<HTMLDivElement | null>;
	endRef: RefObject<HTMLDivElement | null>;
	handleScroll: () => void;
	scrollToBottom: () => void;
	paginationTotal: number | null;
	scrollToMessageId: (messageId: string) => void;
	loadOlderChunk: () => Promise<boolean>;
}

export function useChatMessages(chatId?: string): UseChatMessagesReturn {
	const [messages, loading, privateKeyUnlocked, session] = useUnit([
		$messages,
		$messagesLoading,
		$privateKeyUnlocked,
		$sessionIdentity,
	]);

	const chatMessages = useMemo(
		() => (chatId ? messages.filter((m) => m.chatId === chatId) : messages),
		[messages, chatId],
	);

	const myDeviceId = session?.deviceId ?? '';

	const offsetRef = useRef(0);
	const totalCountRef = useRef<number | null>(null);
	const [paginationTotal, setPaginationTotal] = useState<number | null>(null);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const endRef = useRef<HTMLDivElement | null>(null);
	const nearBottomRef = useRef(true);
	const chatMessagesRef = useRef(chatMessages);
	const authPersonIdRef = useRef(session?.personId);
	const readAckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);


	const latestChatIdRef = useRef<string | undefined>(undefined);
	latestChatIdRef.current = chatId;
	const loadTicketRef = useRef(0);

	useEffect(() => {
		chatMessagesRef.current = chatMessages;
	}, [chatMessages]);

	useEffect(() => {
		authPersonIdRef.current = session?.personId;
	}, [session?.personId]);

	const scheduleReadAck = useCallback(() => {
		if (!chatId) return;
		if (readAckTimerRef.current) clearTimeout(readAckTimerRef.current);

		if (nearBottomRef.current) {
			queryClient.setQueryData(chatReadQueryKeys.unread(chatId), 0);
		}
		readAckTimerRef.current = setTimeout(() => {
			readAckTimerRef.current = null;
			const list = chatMessagesRef.current;
			if (!nearBottomRef.current || list.length === 0) return;
			const me = authPersonIdRef.current;
			if (!me) return;


			const ids: string[] = [];
			const seen = new Set<string>();
			for (const m of list) {
				if (m.pending) continue;
				if (seen.has(m.messageId)) continue;
				if (m.serviceMessage) {
					seen.add(m.messageId);
					ids.push(m.messageId);
					if (ids.length >= 80) break;
					continue;
				}
				if (
					typeof m.senderId === 'string' &&
					m.senderId.length > 0 &&
					m.senderId !== me
				) {
					seen.add(m.messageId);
					ids.push(m.messageId);
					if (ids.length >= 80) break;
				}
			}
			if (ids.length === 0) return;

			const chunkSize = 8;
			const runChunks = async () => {
				for (let i = 0; i < ids.length; i += chunkSize) {
					const part = ids.slice(i, i + chunkSize);
					await Promise.allSettled(part.map((id) => postMarkMessageRead(chatId, id)));
				}
			};

			void runChunks().then(() => {
				if (!nearBottomRef.current || latestChatIdRef.current !== chatId) return;
				queryClient.setQueryData(chatReadQueryKeys.unread(chatId), 0);
				void queryClient.invalidateQueries({
					predicate: (q) => {
						const k = q.queryKey;
						return (
							Array.isArray(k) &&
							k[0] === chatReadQueryKeys.all[0] &&
							k[1] === 'readCount' &&
							k[2] === chatId
						);
					},
				});
				void queryClient.invalidateQueries({
					predicate: (q) => {
						const k = q.queryKey;
						return (
							Array.isArray(k) &&
							k[0] === chatReadQueryKeys.all[0] &&
							k[1] === 'readList' &&
							k[2] === chatId
						);
					},
				});
			});
		}, 200);
	}, [chatId]);

	useEffect(
		() => () => {
			if (readAckTimerRef.current) clearTimeout(readAckTimerRef.current);
		},
		[],
	);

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
			if (!chatId) return;

			const forChatId = chatId;
			loadTicketRef.current += 1;
			const ticket = loadTicketRef.current;

			setMessagesLoading(true);
			try {
				const res = await fetchMessagesFx({ chatId: forChatId, limit: LIMIT, offset: newOffset });

				if (forChatId !== latestChatIdRef.current) return;

				const normalized = res.messages.map((msg) => ({
					...normalizeMessage(msg),
					pending: false,
					error: false,
					errorMessage: undefined,
				}));

				/**
				 * Если приватный ключ разблокирован — пробуем расшифровать E2E-сообщения.
				 * Иначе оставляем как есть; после ввода пароля сработает refetch ниже.
				 */
				const decrypted = privateKeyUnlocked && myDeviceId
					? await decryptMessages(normalized, myDeviceId)
					: normalized;

				if (forChatId !== latestChatIdRef.current) return;

				totalCountRef.current = res.pagination.totalCount;
				setPaginationTotal(res.pagination.totalCount);

				if (replace) {
					const currentMessages = $messages.getState();
					setMessages(mergeFetchedMessagesWithExistingForChat(forChatId, decrypted, currentMessages));
					nearBottomRef.current = true;
					refreshSidebarLastMessage(forChatId);

					if (newOffset === 0) {
						queryClient.setQueryData(chatReadQueryKeys.unread(forChatId), 0);
						const me = session?.personId;
						if (me) {
							const lastOwnId = decrypted.find(
								(m) => !m.pending && !m.serviceMessage && m.senderId === me,
							)?.messageId;
							if (lastOwnId) {
								void queryClient.invalidateQueries({
									queryKey: chatReadQueryKeys.readCount(forChatId, lastOwnId),
								});
							}
						}
						window.setTimeout(() => {
							scheduleReadAck();
						}, 0);
					}
				} else {
					prependMessages(decrypted);
				}

				offsetRef.current = newOffset + decrypted.length;
			} finally {
				if (ticket === loadTicketRef.current) {
					setMessagesLoading(false);
				}
			}
		},
		[chatId, privateKeyUnlocked, myDeviceId, session?.personId, scheduleReadAck],
	);

	const handleScroll = useCallback(() => {
		updateNearBottom();
		scheduleReadAck();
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
	}, [loading, chatMessages.length, loadMessages, updateNearBottom, scheduleReadAck]);

	useLayoutEffect(() => {
		if (!chatId || chatMessages.length === 0) return;
		if (!nearBottomRef.current) return;
		endRef.current?.scrollIntoView({ block: 'end', behavior: 'auto' });
		updateNearBottom();
		scheduleReadAck();
	}, [chatId, chatMessages.length, stickScrollTrigger, scheduleReadAck, updateNearBottom]);

	useEffect(() => {
		if (!chatId || loading || chatMessages.length === 0) return;
		const frame = requestAnimationFrame(() => {
			updateNearBottom();
			scheduleReadAck();
		});
		return () => cancelAnimationFrame(frame);
	}, [chatId, loading, chatMessages.length, scheduleReadAck, updateNearBottom]);

	useEffect(() => {
		if (!chatId) return;

		nearBottomRef.current = true;

		const currentMessages = $messages.getState();
		const tempMessages = currentMessages.filter((m) => m.pending);
		/**
		 * Раньше здесь оставляли только pending — это удаляло историю **всех** чатов из стора.
		 * На iOS эффект часто перезапускается (bfcache, фон, перерисовка), из‑за чего пропадала
		 * история открытого приватного чата и срабатывал auto-delete «пустого» чата.
		 * Не-pending не трогаем: merge после fetch синхронизирует текущий chatId с сервером.
		 */
		const keepAllNonPending = currentMessages.filter((m) => !m.pending);
		setMessages([...tempMessages, ...keepAllNonPending]);
		offsetRef.current = 0;
		totalCountRef.current = null;
		setPaginationTotal(null);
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
		setPaginationTotal(null);
		loadMessages(0, true);
	}, [privateKeyUnlocked, chatId]);

	const scrollToMessageId = useCallback((messageId: string) => {
		const root = containerRef.current;
		if (!root) return;
		try {
			const el = root.querySelector(
				`[data-message-root="1"][data-message-id="${CSS.escape(messageId)}"]`,
			);
			el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
		} catch {
			const el = root.querySelector(`[data-message-root="1"][data-message-id="${messageId}"]`);
			el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
		}
	}, []);

	const loadOlderChunk = useCallback(async (): Promise<boolean> => {
		const container = containerRef.current;
		if (!chatId || loading) return false;
		const total = totalCountRef.current;
		if (total !== null && chatMessages.filter((m) => !m.pending).length >= total) return false;

		if (container) {
			const prevHeight = container.scrollHeight;
			const prevTop = container.scrollTop;
			await loadMessages(offsetRef.current, false);
			requestAnimationFrame(() => {
				const newHeight = container.scrollHeight;
				container.scrollTop = newHeight - prevHeight + prevTop;
			});
		} else {
			await loadMessages(offsetRef.current, false);
		}
		return true;
	}, [chatId, loading, chatMessages, loadMessages]);

	return {
		messages: chatMessages,
		loading,
		containerRef,
		endRef,
		handleScroll,
		scrollToBottom,
		paginationTotal,
		scrollToMessageId,
		loadOlderChunk,
	};
}
