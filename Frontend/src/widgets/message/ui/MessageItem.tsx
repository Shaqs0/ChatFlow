import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUnit } from 'effector-react';
import { createPortal } from 'react-dom';
import { $auth } from '@/features/auth/model/auth';
import { startEditing } from '@/features/edit-message/model/editing';
import { deleteMessageFx } from '@/features/delete-message/model/deleteMessageFx';
import { MessageBubble, type MessageReplyQuoteVM } from '@/entities/message/ui/MessageBubble';
import { MESSAGE_BUBBLE_WIDTH_CLASSNAME } from '@/entities/message/ui/messageBubbleSizing';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { useMediaQuery } from '@/shared/lib/useMediaQuery';
import { MessageContextMenu } from './MessageContextMenu';
import { ServiceMessageBanner } from './ServiceMessageBanner';
import { openPersonInfo } from '@/features/view-person-info/model/view-person-store';
import { setReplyDraft } from '@/features/send-message/model/replyDraft';
import { openForwardDraft } from '@/features/forward-message/model/forwardDraft';
import { UserReportModal } from '@/features/report-user/ui/UserReportModal';
import type { Message } from '@/entities/message/types/message.types';

const MENU_W = 200;
const MENU_MARGIN = 10;
const LONG_PRESS_MS = 480;
const LONG_PRESS_MOVE_PX = 14;

const REPLY_PREVIEW_MAX = 160;

function truncateReplyPreview(text: string): string {
	const x = text.replace(/\s+/g, ' ').trim();
	if (!x) return '';
	return x.length > REPLY_PREVIEW_MAX ? `${x.slice(0, REPLY_PREVIEW_MAX)}…` : x;
}

function replyPreviewLine(msg: Message): string {
	const raw = msg.text?.trim();
	if (raw) return truncateReplyPreview(raw);
	const att = msg.attachments?.[0];
	const name = att?.originalFileName?.trim();
	if (name) return truncateReplyPreview(name);
	return '';
}

type Props = Message & {
	chatId: string;
	isGroupChat?: boolean;
	isSecretChat?: boolean;
	isFirstFromSender?: boolean;
	showReadReceipt?: boolean;
	/** Подсветка при поиске по чату (Telegram‑style). */
	highlightInSearch?: boolean;
	/** Разрешённое сообщение для превью ответа (если уже есть в ленте). */
	replyTargetMessage?: Message | null;
	onJumpToMessage?: (messageId: string) => void;
};

function GroupIncomingAvatar({ personId }: { personId: string }) {
	const person = usePerson(personId);
	const fullName = formatPersonName(person, '');
	const avatar =
		person?.image?.url ||
		`https://ui-avatars.com/api/?name=${encodeURIComponent(fullName || '?')}&background=E9EEF5&color=1D4ED8`;

	return (
		<button
			type="button"
			onClick={(e) => {
				e.stopPropagation();
				openPersonInfo(personId);
			}}
			className="h-11 w-11 shrink-0 rounded-full p-0 shadow-md ring-2 ring-white transition hover:opacity-90 hover:ring-sky-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:ring-slate-800/90"
			aria-label={fullName || personId}
		>
			<img src={avatar} alt="" className="h-full w-full rounded-full object-cover" />
		</button>
	);
}

export function MessageItem({
	chatId,
	messageId,
	text,
	created,
	updated,
	pending,
	error,
	errorMessage,
	senderId,
	messageType,
	serviceMessage,
	attachments,
	forwardedFrom,
	replyMessageId,
	isGroupChat = false,
	isSecretChat = false,
	isFirstFromSender = true,
	showReadReceipt = false,
	highlightInSearch = false,
	replyTargetMessage = null,
	onJumpToMessage,
}: Props) {
	const { t } = useTranslation();
	const auth = useUnit($auth);
	const [start, delFx] = useUnit([startEditing, deleteMessageFx]);

	const isMine = pending || auth?.personId === senderId;
	const senderPerson = usePerson(!isMine && isGroupChat ? senderId : null);

	const forwardPid = forwardedFrom?.originalSenderId?.trim() || null;
	const forwardPerson = usePerson(forwardPid);

	const quotedPerson = usePerson(
		replyTargetMessage && !replyTargetMessage.serviceMessage ? replyTargetMessage.senderId : null,
	);

	const [menuVisible, setMenuVisible] = useState(false);
	const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
	const [reportOpen, setReportOpen] = useState(false);
	const messageRef = useRef<HTMLDivElement>(null);
	const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);

	const openMenuOnClick = useMediaQuery('(hover: hover) and (pointer: fine)');

	const clearLongPress = useCallback(() => {
		if (longPressTimerRef.current !== null) {
			clearTimeout(longPressTimerRef.current);
			longPressTimerRef.current = null;
		}
		longPressOriginRef.current = null;
	}, []);

	const openMenuFromBubbleRect = useCallback(() => {
		if (serviceMessage) return;
		if (!messageRef.current) return;
		const rect = messageRef.current.getBoundingClientRect();
		const rawX = isMine ? rect.right - MENU_W : rect.left;
		const maxX = window.innerWidth - MENU_W - MENU_MARGIN;
		const x = Math.min(Math.max(rawX, MENU_MARGIN), Math.max(MENU_MARGIN, maxX));
		setMenuPos({ x, y: rect.top - 70 });
		setMenuVisible(true);
	}, [isMine, serviceMessage]);

	const openMenuFromClientPoint = useCallback((clientX: number, clientY: number) => {
		if (serviceMessage) return;
		const vw = window.innerWidth;
		let x = clientX - MENU_W / 2;
		x = Math.min(Math.max(x, MENU_MARGIN), Math.max(MENU_MARGIN, vw - MENU_W - MENU_MARGIN));
		const y = Math.max(MENU_MARGIN, clientY - 72);
		setMenuPos({ x, y });
		setMenuVisible(true);
	}, [serviceMessage]);

	const handleClick = useCallback(() => {
		if (!openMenuOnClick) return;
		openMenuFromBubbleRect();
	}, [openMenuOnClick, openMenuFromBubbleRect]);

	const handleContextMenu = useCallback(
		(e: React.MouseEvent) => {
			if (serviceMessage) return;
			e.preventDefault();
			openMenuFromClientPoint(e.clientX, e.clientY);
		},
		[openMenuFromClientPoint, serviceMessage],
	);

	const handlePointerDown = useCallback(
		(e: React.PointerEvent) => {
			if (openMenuOnClick || e.pointerType !== 'touch' || serviceMessage) return;
			clearLongPress();
			longPressOriginRef.current = { x: e.clientX, y: e.clientY };
			longPressTimerRef.current = setTimeout(() => {
				longPressTimerRef.current = null;
				longPressOriginRef.current = null;
				openMenuFromClientPoint(e.clientX, e.clientY);
			}, LONG_PRESS_MS);
		},
		[openMenuOnClick, serviceMessage, clearLongPress, openMenuFromClientPoint],
	);

	const handlePointerMove = useCallback(
		(e: React.PointerEvent) => {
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

	const handleEdit = () => {
		if (!chatId) return;
		start({ chatId, messageId, text });
	};

	const handleDelete = () => {
		if (!chatId) return;
		delFx({ chatId, messageId });
	};

	const handleReply = () => {
		if (!chatId) return;
		const preview = text.length > 120 ? `${text.slice(0, 120)}…` : text;
		setReplyDraft({ chatId, messageId, senderId, textPreview: preview });
	};

	const handleForward = () => {
		if (!chatId) return;
		openForwardDraft({ fromChatId: chatId, messageId });
	};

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

	const reportModalEl =
		reportOpen && !isMine ? (
			<UserReportModal
				open={reportOpen}
				onClose={() => setReportOpen(false)}
				targetPersonId={senderId}
				chatId={chatId}
				messageId={messageId}
				fromMessage
			/>
		) : null;

	if (serviceMessage) {
		const serviceMsg: Message = {
			messageId,
			chatId,
			text,
			senderId,
			messageType,
			serviceMessage,
			created,
			updated,
		};
		return <ServiceMessageBanner message={serviceMsg} />;
	}

	const stretchGroupBubble = Boolean(isGroupChat && !isMine && isFirstFromSender);

	const forwardedBubbleMeta =
		forwardPid && forwardedFrom
			? {
					originalSenderId: forwardedFrom.originalSenderId,
					senderLabel:
						formatPersonName(forwardPerson, forwardedFrom.originalSenderId).trim() ||
						forwardPid.slice(0, 8),
				}
			: null;

	let replyQuoteVm: MessageReplyQuoteVM | null = null;
	if (replyMessageId) {
		if (!replyTargetMessage) {
			replyQuoteVm = {
				messageId: replyMessageId,
				senderLabel: '…',
				textPreview: '',
				unavailable: true,
			};
		} else if (replyTargetMessage.serviceMessage) {
			replyQuoteVm = {
				messageId: replyMessageId,
				senderLabel: t('chat.serviceMessagePreview'),
				textPreview: '',
				unavailable: false,
			};
		} else {
			const previewRaw = replyPreviewLine(replyTargetMessage);
			replyQuoteVm = {
				messageId: replyMessageId,
				senderLabel:
					formatPersonName(quotedPerson, replyTargetMessage.senderId).trim() ||
					replyTargetMessage.senderId.slice(0, 8),
				textPreview: previewRaw || t('chat.emptyMessagePreview'),
				unavailable: false,
			};
		}
	}

	const bubble = (
		<MessageBubble
			text={text}
			isMine={isMine}
			isGroupChat={isGroupChat}
			pending={pending}
			error={error}
			errorMessage={errorMessage}
			created={created}
			updated={updated}
			messageType={messageType}
			appearance={isGroupChat && !isMine ? 'groupIncoming' : 'default'}
			stretchToColumn={stretchGroupBubble}
			chatId={chatId}
			messageId={messageId}
			attachments={attachments}
			groupReadReceipt={showReadReceipt}
			highlightSearchMatch={highlightInSearch}
			forwardedMeta={forwardedBubbleMeta}
			replyQuote={replyQuoteVm}
			onForwardSenderClick={(personId) => openPersonInfo(personId)}
			onReplyQuoteClick={replyQuoteVm && onJumpToMessage ? onJumpToMessage : undefined}
		/>
	);

	const menuPortal =
		menuVisible && menuPos ? (
			createPortal(
				<MessageContextMenu
					chatId={chatId}
					messageId={messageId}
					onEdit={handleEdit}
					onDelete={handleDelete}
					onReply={handleReply}
					onForward={handleForward}
					onReport={!isMine ? () => setReportOpen(true) : undefined}
					showForward={!isSecretChat && !pending}
					onClose={() => setMenuVisible(false)}
					isOpen
					isMine={isMine}
					anchorPosition={menuPos}
					containerRef={messageRef}
				/>,
				document.body,
			)
		) : null;

	const bubbleWrapClass = openMenuOnClick ? 'cursor-pointer' : 'cursor-default select-none [-webkit-touch-callout:none]';
	const bubbleInteractiveClass = `${bubbleWrapClass} touch-manipulation`.trim();

	/** Хитбокс совпадает по ширине с пузырьком (`messageBubbleSizing`). */
	const bubbleHitboxClass =
		`flex flex-col ${MESSAGE_BUBBLE_WIDTH_CLASSNAME} ${bubbleInteractiveClass}`.trim();

	if (!isGroupChat) {
		return (
			<>
				<div className={`flex min-h-0 w-full min-w-0 ${isMine ? 'justify-end' : 'justify-start'}`}>
					<div
						ref={messageRef}
						data-message-root="1"
						data-message-id={messageId}
						role="presentation"
						onClick={handleClick}
						onContextMenu={handleContextMenu}
						onPointerDown={handlePointerDown}
						onPointerMove={handlePointerMove}
						onPointerUp={handlePointerEnd}
						onPointerCancel={handlePointerEnd}
						className={bubbleHitboxClass}
					>
						{bubble}
					</div>
				</div>
				{menuPortal}
				{reportModalEl}
			</>
		);
	}

	if (isMine) {
		return (
			<>
				<div className="flex min-h-0 min-w-0 w-full justify-end">
					<div
						ref={messageRef}
						data-message-root="1"
						data-message-id={messageId}
						role="presentation"
						onClick={handleClick}
						onContextMenu={handleContextMenu}
						onPointerDown={handlePointerDown}
						onPointerMove={handlePointerMove}
						onPointerUp={handlePointerEnd}
						onPointerCancel={handlePointerEnd}
						className={`${bubbleHitboxClass} items-end text-right`}
					>
						{bubble}
					</div>
				</div>
				{menuPortal}
				{reportModalEl}
			</>
		);
	}

	const fullName = formatPersonName(senderPerson, senderId).trim() || '…';

	return (
		<>
			<div className="flex w-full max-w-full gap-3 pointer-events-none">
				<div className="pointer-events-auto flex w-11 shrink-0 flex-col justify-end pb-0.5 pt-0.5">
					{isFirstFromSender ? (
						<GroupIncomingAvatar personId={senderId} />
					) : (
						<span className="block min-h-[2px] w-11" aria-hidden />
					)}
				</div>
				<div className="pointer-events-none flex min-h-0 min-w-0 flex-1 flex-col items-stretch gap-1">
					<div
						ref={messageRef}
						data-message-root="1"
						data-message-id={messageId}
						role="presentation"
						onClick={handleClick}
						onContextMenu={handleContextMenu}
						onPointerDown={handlePointerDown}
						onPointerMove={handlePointerMove}
						onPointerUp={handlePointerEnd}
						onPointerCancel={handlePointerEnd}
						className={`pointer-events-auto flex flex-col ${MESSAGE_BUBBLE_WIDTH_CLASSNAME} gap-1 self-start ${bubbleInteractiveClass}`}
					>
						{isFirstFromSender ? (
							<>
								<button
									type="button"
									onClick={(e) => {
										e.stopPropagation();
										openPersonInfo(senderId);
									}}
									onPointerDown={(e) => e.stopPropagation()}
									className="max-w-full break-words pl-0.5 text-left text-[15px] font-semibold leading-tight tracking-tight text-[#2b9ce6] underline-offset-2 hover:underline dark:text-sky-400"
								>
									{fullName}
								</button>
								{bubble}
							</>
						) : (
							bubble
						)}
					</div>
				</div>
			</div>
			{menuPortal}
			{reportModalEl}
		</>
	);
}
