import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { useUnit } from 'effector-react';
import { startEditing } from '@/features/editMessage/model/editing';
import { deleteMessageFx } from '@/features/deleteMessage/model/deleteMessageFx';
import { setReplyDraft } from '@/features/sendMessage/model/replyDraft';
import { openForwardDraft } from '@/features/forwardMessage/model/forwardDraft';
import { useMediaQuery } from '@/shared/lib/useMediaQuery';
import type { MessageAttachment } from '@/entities/message/types/message.types';

const MENU_W = 200;
const MENU_MARGIN = 10;
const LONG_PRESS_MS = 480;
const LONG_PRESS_MOVE_PX = 14;

export type UseMessageItemHandlersParams = {
	chatId: string;
	messageId: string;
	text: string;
	senderId: string;
	isMine: boolean;
	isSecretChat: boolean;
	pending?: boolean;
	serviceMessage?: unknown;
	attachments?: MessageAttachment[];
};

export function useMessageItemHandlers({
	chatId,
	messageId,
	text,
	senderId,
	isMine,
	isSecretChat,
	pending,
	serviceMessage,
	attachments,
}: UseMessageItemHandlersParams) {
	const { t } = useTranslation();
	const [start, delFx] = useUnit([startEditing, deleteMessageFx]);

	const [menuVisible, setMenuVisible] = useState(false);
	const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
	const [reportOpen, setReportOpen] = useState(false);

	const messageRef = useRef<HTMLDivElement>(null);
	const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);

	const openMenuOnClick = useMediaQuery('(hover: hover) and (pointer: fine)');
	const isServiceMessage = Boolean(serviceMessage);

	const clearLongPress = useCallback(() => {
		if (longPressTimerRef.current !== null) {
			clearTimeout(longPressTimerRef.current);
			longPressTimerRef.current = null;
		}
		longPressOriginRef.current = null;
	}, []);

	const openMenuFromBubbleRect = useCallback(() => {
		if (isServiceMessage) return;
		if (!messageRef.current) return;
		const rect = messageRef.current.getBoundingClientRect();
		const rawX = isMine ? rect.right - MENU_W : rect.left;
		const maxX = window.innerWidth - MENU_W - MENU_MARGIN;
		const x = Math.min(Math.max(rawX, MENU_MARGIN), Math.max(MENU_MARGIN, maxX));
		setMenuPos({ x, y: rect.top - 70 });
		setMenuVisible(true);
	}, [isMine, isServiceMessage]);

	const openMenuFromClientPoint = useCallback(
		(clientX: number, clientY: number) => {
			if (isServiceMessage) return;
			const vw = window.innerWidth;
			let x = clientX - MENU_W / 2;
			x = Math.min(Math.max(x, MENU_MARGIN), Math.max(MENU_MARGIN, vw - MENU_W - MENU_MARGIN));
			const y = Math.max(MENU_MARGIN, clientY - 72);
			setMenuPos({ x, y });
			setMenuVisible(true);
		},
		[isServiceMessage],
	);

	const closeMenu = useCallback(() => setMenuVisible(false), []);

	const handleClick = useCallback(() => {
		if (!openMenuOnClick) return;
		openMenuFromBubbleRect();
	}, [openMenuOnClick, openMenuFromBubbleRect]);

	const handleContextMenu = useCallback(
		(e: ReactMouseEvent) => {
			if (isServiceMessage) return;
			e.preventDefault();
			openMenuFromClientPoint(e.clientX, e.clientY);
		},
		[openMenuFromClientPoint, isServiceMessage],
	);

	const handlePointerDown = useCallback(
		(e: ReactPointerEvent) => {
			if (openMenuOnClick || e.pointerType !== 'touch' || isServiceMessage) return;
			clearLongPress();
			longPressOriginRef.current = { x: e.clientX, y: e.clientY };
			longPressTimerRef.current = setTimeout(() => {
				longPressTimerRef.current = null;
				longPressOriginRef.current = null;
				openMenuFromClientPoint(e.clientX, e.clientY);
			}, LONG_PRESS_MS);
		},
		[openMenuOnClick, isServiceMessage, clearLongPress, openMenuFromClientPoint],
	);

	const handlePointerMove = useCallback(
		(e: ReactPointerEvent) => {
			if (!longPressTimerRef.current || !longPressOriginRef.current) return;
			const o = longPressOriginRef.current;
			const dx = e.clientX - o.x;
			const dy = e.clientY - o.y;
			if (dx * dx + dy * dy > LONG_PRESS_MOVE_PX * LONG_PRESS_MOVE_PX) clearLongPress();
		},
		[clearLongPress],
	);

	const handlePointerEnd = useCallback(() => {
		clearLongPress();
	}, [clearLongPress]);

	const handleEdit = useCallback(() => {
		start({ chatId, messageId, text });
	}, [start, chatId, messageId, text]);

	const handleDelete = useCallback(() => {
		delFx({ chatId, messageId });
	}, [delFx, chatId, messageId]);

	const handleReply = useCallback(() => {
		const preview = text.length > 120 ? `${text.slice(0, 120)}…` : text;
		setReplyDraft({ chatId, messageId, senderId, textPreview: preview });
	}, [chatId, messageId, senderId, text]);

	const handleForward = useCallback(() => {
		openForwardDraft({ fromChatId: chatId, messageId });
	}, [chatId, messageId]);

	const handleReport = useCallback(() => setReportOpen(true), []);

	const handleCopy = useCallback(async () => {
		const name = attachments?.[0]?.originalFileName?.trim();
		const toCopy = text.trim() || name || '';
		if (!toCopy) {
			toast.info(t('messageMenu.copyNothing'));
			return;
		}
		try {
			await navigator.clipboard.writeText(toCopy);
			toast.success(t('messageMenu.copySuccess'));
		} catch {
			toast.error(t('messageMenu.copyFailed'));
		}
	}, [text, attachments, t]);

	useEffect(() => {
		if (!menuVisible) return;
		const handleOutside = (e: PointerEvent) => {
			const target = e.target as Node;
			const menuElement = document.querySelector('[data-message-context-menu="true"]');
			if (menuElement?.contains(target)) return;
			if (!messageRef.current?.contains(target)) setMenuVisible(false);
		};
		document.addEventListener('pointerdown', handleOutside, true);
		return () => document.removeEventListener('pointerdown', handleOutside, true);
	}, [menuVisible]);

	useEffect(() => () => clearLongPress(), [clearLongPress]);

	const bubbleInteractionClass = openMenuOnClick
		? 'cursor-pointer'
		: 'cursor-default select-none [-webkit-touch-callout:none]';

	const bubbleHandlers = {
		onClick: handleClick,
		onContextMenu: handleContextMenu,
		onPointerDown: handlePointerDown,
		onPointerMove: handlePointerMove,
		onPointerUp: handlePointerEnd,
		onPointerCancel: handlePointerEnd,
	};

	return {
		messageRef,
		menuVisible,
		menuPos,
		reportOpen,
		setReportOpen,
		closeMenu,
		openMenuOnClick,
		showForward: !isSecretChat && !pending,
		handleEdit,
		handleDelete,
		handleReply,
		handleForward,
		handleReport,
		handleCopy,
		bubbleInteractionClass,
		bubbleHandlers,
	};
}
