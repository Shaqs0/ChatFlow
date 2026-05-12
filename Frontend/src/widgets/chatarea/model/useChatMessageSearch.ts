import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Message } from '@/entities/message/types/message.types';

type Ctx = {
	chatId: string | undefined;
	messages: Message[];
	scrollToMessageId: (messageId: string) => void;
	loadOlderChunk: () => Promise<boolean>;
	paginationTotal: number | null;
	loadingMessages: boolean;
};

export type ChatHeaderMessageSearchBindings = {
	open: boolean;
	setOpen: (v: boolean) => void;
	query: string;
	setQuery: (q: string) => void;
	close: () => void;
	matchOrdinalLabel: string;
	canPrevMatch: boolean;
	canNextMatch: boolean;
	goOlderMatch: () => void;
	goNewerMatch: () => void;
	loadOlderAndRefresh: () => void;
	loadingOlderForSearch: boolean;
	showLoadOlderHint: boolean;
	matchesCount: number;
	highlightedMessageId: string | null;
	/** Однострочный фрагмент текущего совпадения для превью в шапке */
	currentMatchSnippet: string | null;
	/** ISO время сообщения для подписи под превью */
	currentMatchCreated: string | undefined;
	/** История сообщений синхронизируется — для спиннера в строке поиска */
	loadingMessages: boolean;
};

function normalizeMatches(chatId: string | undefined, messages: Message[], query: string): Message[] {
	const q = query.trim().toLowerCase();
	if (!q || !chatId) return [];
	return messages
		.filter(
			(m) =>
				m.chatId === chatId &&
				!m.serviceMessage &&
				!m.pending &&
				Boolean(m.text?.trim()) &&
				m.text.toLowerCase().includes(q),
		)
		.sort((a, b) => new Date(a.created ?? 0).getTime() - new Date(b.created ?? 0).getTime());
}

/** Поиск по тексту среди уже загруженных сообщений + подгрузка истории через loadOlderChunk. */
export function useChatMessageSearch({
	chatId,
	messages,
	scrollToMessageId,
	loadOlderChunk,
	paginationTotal,
	loadingMessages,
}: Ctx): ChatHeaderMessageSearchBindings {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState('');
	const [activeIndex, setActiveIndex] = useState(-1);
	const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
	const [loadingOlderForSearch, setLoadingOlderForSearch] = useState(false);
	const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const currentIdRef = useRef<string | null>(null);

	const matches = useMemo(
		() => normalizeMatches(chatId, messages, query),
		[chatId, messages, query],
	);

	const loadedNonPendingCount = useMemo(
		() => messages.filter((m) => m.chatId === chatId && !m.pending).length,
		[messages, chatId],
	);

	const canLoadOlder =
		Boolean(chatId && query.trim()) &&
		paginationTotal != null &&
		loadedNonPendingCount < paginationTotal &&
		!loadingMessages;

	useEffect(() => {
		currentIdRef.current = null;
		setActiveIndex(-1);
	}, [query, chatId]);

	useEffect(() => {
		if (matches.length === 0) {
			setActiveIndex(-1);
			return;
		}
		const byId = currentIdRef.current
			? matches.findIndex((m) => m.messageId === currentIdRef.current)
			: -1;
		if (byId >= 0) {
			setActiveIndex(byId);
			return;
		}
		setActiveIndex(matches.length - 1);
	}, [matches]);

	const activeMatch = activeIndex >= 0 ? matches[activeIndex] : null;

	const currentMatchSnippet = useMemo(() => {
		if (!activeMatch?.text?.trim()) return null;
		const one = activeMatch.text.replace(/\s+/g, ' ').trim();
		return one.length > 220 ? `${one.slice(0, 220)}…` : one;
	}, [activeMatch]);

	const currentMatchCreated = activeMatch?.created;

	const currentMatchId = activeMatch?.messageId ?? null;

	useEffect(() => {
		if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
		if (!currentMatchId) {
			setHighlightedMessageId(null);
			return;
		}
		currentIdRef.current = currentMatchId;
		scrollToMessageId(currentMatchId);
		setHighlightedMessageId(currentMatchId);
		/** Пока панель поиска открыта — держим подсветку и на списке видно «текущее»; закрыта — короткий акцент без панели превью не бывает */
		if (!open) {
			highlightTimerRef.current = setTimeout(() => setHighlightedMessageId(null), 3200);
		}
		return () => {
			if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
		};
	}, [activeIndex, currentMatchId, scrollToMessageId, open]);

	const close = useCallback(() => {
		setOpen(false);
		setQuery('');
		setActiveIndex(-1);
		currentIdRef.current = null;
		setHighlightedMessageId(null);
	}, []);

	const goOlderMatch = useCallback(() => {
		setActiveIndex((i) => (i > 0 ? i - 1 : i));
	}, []);

	const goNewerMatch = useCallback(() => {
		setActiveIndex((i) => {
			if (matches.length === 0) return -1;
			return i < matches.length - 1 ? i + 1 : i;
		});
	}, [matches.length]);

	const loadOlderAndRefresh = useCallback(async () => {
		if (!canLoadOlder || loadingOlderForSearch) return;
		setLoadingOlderForSearch(true);
		try {
			await loadOlderChunk();
		} finally {
			setLoadingOlderForSearch(false);
		}
	}, [canLoadOlder, loadOlderChunk, loadingOlderForSearch]);

	useEffect(() => {
		setOpen(false);
		setQuery('');
		setActiveIndex(-1);
		currentIdRef.current = null;
		setHighlightedMessageId(null);
	}, [chatId]);

	return {
		open,
		setOpen,
		query,
		setQuery,
		close,
		matchesCount: matches.length,
		matchOrdinalLabel:
			activeIndex >= 0 && matches.length > 0 ? `${activeIndex + 1} / ${matches.length}` : '0 / 0',
		canPrevMatch: activeIndex > 0,
		canNextMatch: activeIndex >= 0 && activeIndex < matches.length - 1,
		goOlderMatch,
		goNewerMatch,
		loadOlderAndRefresh,
		loadingOlderForSearch,
		showLoadOlderHint: Boolean(query.trim() && paginationTotal != null && loadedNonPendingCount < paginationTotal),
		highlightedMessageId,
		currentMatchSnippet,
		currentMatchCreated,
		loadingMessages,
	};
}
