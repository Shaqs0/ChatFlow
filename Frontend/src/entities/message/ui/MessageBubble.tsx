import { useTranslation } from 'react-i18next';
import type { SyntheticEvent } from 'react';
import { formatTime } from '@/shared/lib/formatTime';
import { messageShowsEditedLabel } from '@/shared/lib/messageEdited';
import { MESSAGE_BUBBLE_WIDTH_CLASSNAME } from './messageBubbleSizing';
import type { Message, MessageAttachment } from '../types/message.types';
import { MessageAttachments } from './MessageAttachments';
import { GroupReadMeta } from '@/features/chat-read/ui/GroupReadMeta';

export type MessageReplyQuoteVM = {
	messageId: string;
	senderLabel: string;
	textPreview: string;
	unavailable?: boolean;
};

export type MessageForwardedMetaVM = {
	originalSenderId: string;
	senderLabel: string;
};

function ForwardHeaderIcon({ className }: { className?: string }) {
	return (
		<svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
			<path
				d="M13 5h5v5M18 5l-7 7M5 19h6a4 4 0 004-4v-4"
				stroke="currentColor"
				strokeWidth="1.75"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

type Props = Pick<Message, 'text' | 'created' | 'updated' | 'pending' | 'error' | 'errorMessage' | 'messageType'> & {
	isMine: boolean;
	isGroupChat?: boolean;
	appearance?: 'default' | 'groupIncoming';
	stretchToColumn?: boolean;
	chatId?: string;
	messageId?: string;
	attachments?: MessageAttachment[];
	groupReadReceipt?: boolean;
	/** Активное совпадение поиска по чату — лёгкий акцент у нижней кромке пузырька. */
	highlightSearchMatch?: boolean;
	forwardedMeta?: MessageForwardedMetaVM | null;
	replyQuote?: MessageReplyQuoteVM | null;
	onForwardSenderClick?: (personId: string) => void;
	onReplyQuoteClick?: (quotedMessageId: string) => void;
};

export function MessageBubble({
	text,
	isMine,
	isGroupChat = false,
	pending,
	error,
	errorMessage,
	created,
	updated,
	messageType,
	appearance = 'default',
	stretchToColumn = false,
	chatId,
	messageId,
	attachments,
	groupReadReceipt = false,
	highlightSearchMatch = false,
	forwardedMeta,
	replyQuote,
	onForwardSenderClick,
	onReplyQuoteClick,
}: Props) {
	const { t } = useTranslation();

	const layoutCls = stretchToColumn
		? 'flex w-full min-w-0 max-w-none flex-col'
		: `block align-top ${MESSAGE_BUBBLE_WIDTH_CLASSNAME}`;

	const metaRowCls = isGroupChat && isMine ? 'flex-nowrap' : 'flex-wrap';

	const tone = isMine
		? 'rounded-2xl rounded-br-md bg-blue-500 text-white shadow-sm dark:bg-blue-600 dark:shadow-black/20'
		: appearance === 'groupIncoming'
			? 'rounded-2xl rounded-tl-md bg-white text-slate-900 shadow-[0_1px_0.5px_rgba(0,0,0,0.12),0_2px_8px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.05] dark:bg-[#2b5278] dark:text-slate-100 dark:ring-white/[0.08] dark:shadow-black/25'
			: 'rounded-2xl rounded-tl-md bg-gray-200 text-gray-900 dark:bg-slate-700 dark:text-slate-100';

	const timeTone = isMine
		? 'text-white/90'
		: appearance === 'groupIncoming'
			? 'text-slate-500 dark:text-slate-300/90'
			: 'text-gray-600 dark:text-slate-400';

	const failureText = error ? errorMessage?.trim() || t('message.sendFailed') : '';

	const replyBorderCls = isMine
		? 'border-white/75'
		: appearance === 'groupIncoming'
			? 'border-[#70baf7] dark:border-sky-400/85'
			: 'border-blue-500 dark:border-sky-400';

	const replyBgCls = isMine
		? 'bg-white/14 hover:bg-white/22'
		: appearance === 'groupIncoming'
			? 'bg-black/[0.06] hover:bg-black/[0.09] dark:bg-black/25 dark:hover:bg-black/35'
			: 'bg-black/[0.05] hover:bg-black/[0.08] dark:bg-white/[0.07] dark:hover:bg-white/[0.12]';

	const replyNameCls = isMine
		? 'text-white font-semibold'
		: appearance === 'groupIncoming'
			? 'text-[#70baf7] dark:text-sky-300 font-semibold'
			: 'text-blue-600 dark:text-sky-400 font-semibold';

	const replyPreviewCls = isMine ? 'text-white/82' : 'text-slate-600 dark:text-slate-300/95';

	/** Контрастные плашки без «/[0.xx]» — в Tailwind v4 такие классы иногда не попадают в CSS и блок визуально пропадает. */
	const forwardPanelCls = isMine
		? 'bg-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] ring-1 ring-white/30'
		: appearance === 'groupIncoming'
			? 'bg-slate-100/95 ring-1 ring-slate-200/90 dark:bg-slate-950/55 dark:ring-white/15'
			: 'bg-white/90 ring-1 ring-slate-200/85 dark:bg-slate-900/55 dark:ring-white/12';

	const forwardBarCls = isMine
		? 'bg-linear-to-b from-white/90 to-white/50'
		: appearance === 'groupIncoming'
			? 'bg-linear-to-b from-sky-500 to-sky-600 dark:from-sky-400 dark:to-sky-500'
			: 'bg-linear-to-b from-blue-500 to-blue-600 dark:from-sky-400 dark:to-sky-500';

	const forwardCaptionCls = isMine
		? 'text-white/80'
		: appearance === 'groupIncoming'
			? 'text-slate-500 dark:text-slate-200'
			: 'text-slate-500 dark:text-slate-300';

	const forwardIconCls = isMine
		? 'text-white/70'
		: appearance === 'groupIncoming'
			? 'text-slate-400 dark:text-slate-300'
			: 'text-slate-500 dark:text-slate-400';

	const forwardNameCls = isMine
		? 'text-[15px] font-semibold leading-tight text-white hover:text-white focus-visible:text-white rounded-md px-0.5 -mx-0.5 transition-colors hover:bg-white/15 focus-visible:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40'
		: appearance === 'groupIncoming'
			? 'text-[15px] font-semibold leading-tight text-[#0d6ebd] hover:text-[#0958a8] dark:text-sky-200 dark:hover:text-sky-100 rounded-md px-0.5 -mx-0.5 transition-colors hover:bg-slate-200/80 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/50'
			: 'text-[15px] font-semibold leading-tight text-blue-700 hover:text-blue-900 dark:text-sky-300 dark:hover:text-sky-200 rounded-md px-0.5 -mx-0.5 transition-colors hover:bg-slate-100/90 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/45';

	const stopBubble = (e: SyntheticEvent) => {
		e.stopPropagation();
	};

	return (
		<div
			className={`${layoutCls} px-3 py-2 text-[15px] leading-snug transition-all ${tone} ${pending ? 'italic opacity-70' : ''}`}
		>
			<div className={stretchToColumn ? 'contents' : 'flex w-full min-h-0 flex-col'}>
				{forwardedMeta ? (
					<div
						className={`mb-2.5 flex min-w-0 gap-2.5 rounded-xl px-2.5 py-2 ${forwardPanelCls}`}
						role="group"
						aria-label={`${t('message.forwardedFrom')} ${forwardedMeta.senderLabel}`}
					>
						<div className={`mt-0.5 w-[3px] shrink-0 self-stretch rounded-full ${forwardBarCls}`} aria-hidden />
						<div className="flex min-w-0 flex-1 gap-2">
							<ForwardHeaderIcon className={`h-[18px] w-[18px] shrink-0 translate-y-px ${forwardIconCls}`} />
							<div className="min-w-0 flex-1">
								<p className={`text-[11.5px] font-medium leading-snug tracking-wide ${forwardCaptionCls}`}>
									{t('message.forwardedFrom')}
								</p>
								<button
									type="button"
									onClick={(e) => {
										stopBubble(e);
										onForwardSenderClick?.(forwardedMeta.originalSenderId);
									}}
									onPointerDown={stopBubble}
									className={`mt-0.5 block w-full min-w-0 truncate text-left touch-manipulation ${forwardNameCls}`}
								>
									{forwardedMeta.senderLabel}
								</button>
							</div>
						</div>
					</div>
				) : null}

				{replyQuote ? (
					<button
						type="button"
						onClick={(e) => {
							stopBubble(e);
							onReplyQuoteClick?.(replyQuote.messageId);
						}}
						onPointerDown={stopBubble}
						className={`mb-2 flex w-full min-w-0 gap-2 rounded-md border-l-[3px] py-1.5 pr-2 pl-2.5 text-left touch-manipulation ${replyBorderCls} ${replyBgCls} ${onReplyQuoteClick ? 'cursor-pointer active:opacity-90' : 'cursor-default'}`}
					>
						<div className="min-w-0 flex-1">
							<div className={`truncate text-[13px] ${replyNameCls}`}>{replyQuote.senderLabel}</div>
							<div className={`truncate text-[13px] ${replyPreviewCls}`}>
								{replyQuote.unavailable ? t('message.replyUnavailable') : replyQuote.textPreview}
							</div>
						</div>
					</button>
				) : null}

				{chatId && messageId && attachments && attachments.length > 0 ? (
					<MessageAttachments chatId={chatId} messageId={messageId} attachments={attachments} isMine={isMine} />
				) : null}
				{text ? (
					<span className={`block w-full whitespace-pre-wrap break-words ${isMine ? 'text-right' : ''}`}>{text}</span>
				) : null}
				{error && failureText ? (
					<p
						className={`mt-2 max-w-full text-[13px] font-medium leading-snug text-red-600 dark:text-red-400 ${isMine ? 'text-right' : ''}`}
						role="alert"
					>
						{failureText}
					</p>
				) : null}
				<div
					className={`mt-1.5 flex w-full min-w-0 ${metaRowCls} items-center justify-end gap-x-1.5 gap-y-0 ${timeTone}`}
				>
					{isMine && groupReadReceipt && chatId && messageId ? (
						<GroupReadMeta chatId={chatId} messageId={messageId} pending={!!pending} />
					) : null}
					<span className="text-[11px] tabular-nums">
						{formatTime(created)}
						{messageShowsEditedLabel({ messageType, created, updated }) && (
							<span
								className={`ml-1 text-[10px] italic ${isMine ? 'text-white/70' : 'text-gray-500 dark:text-slate-500'}`}
							>
								({t('message.edited')})
							</span>
						)}
					</span>
				</div>
				{highlightSearchMatch ? (
					<div className="pointer-events-none mx-0 mt-2 w-full shrink-0 px-0.5" aria-hidden>
						<div className="h-0.5 w-full rounded-full bg-linear-to-r from-transparent via-white/90 to-transparent" />
					</div>
				) : null}
			</div>
		</div>
	);
}
