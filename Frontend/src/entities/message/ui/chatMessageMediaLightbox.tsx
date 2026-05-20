import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { fetchChatMediaBlob } from '@/entities/api/chatMedia';
import type { MessageAttachment } from '@/entities/message/types/message.types';
import { CloseIcon, ChevronLeftIcon, ChevronRightIcon } from '@/shared/ui/icons/actionIcons';

type Props = {
	open: boolean;
	images: MessageAttachment[];
	chatId: string;
	messageId: string;
	initialIndex: number;
	onClose: () => void;
};

export function ChatMessageMediaLightbox({
	open,
	images,
	chatId,
	messageId,
	initialIndex,
	onClose,
}: Props) {
	const { t } = useTranslation();
	const [index, setIndex] = useState(0);
	const [url, setUrl] = useState<string | null>(null);
	const [loadState, setLoadState] = useState<'loading' | 'error' | 'ready'>('loading');
	const touchStartX = useRef<number | null>(null);

	useEffect(() => {
		if (!open) return;
		const clamped = Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1));
		setIndex(clamped);
	}, [open, initialIndex, images.length]);

	const att = images[index];

	useEffect(() => {
		if (!open || !att) {
			setUrl(null);
			setLoadState('loading');
			return;
		}
		let objectUrl: string | null = null;
		let cancelled = false;
		setLoadState('loading');
		setUrl(null);
		void (async () => {
			try {
				const { blob } = await fetchChatMediaBlob(chatId, messageId, att.attachmentId);
				if (cancelled) return;
				objectUrl = URL.createObjectURL(blob);
				setUrl(objectUrl);
				setLoadState('ready');
			} catch {
				if (!cancelled) setLoadState('error');
			}
		})();
		return () => {
			cancelled = true;
			if (objectUrl) URL.revokeObjectURL(objectUrl);
		};
	}, [open, att, chatId, messageId]);

	useEffect(() => {
		if (!open) return;
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = prev;
		};
	}, [open]);

	const go = useCallback(
		(dir: -1 | 1) => {
			setIndex((i) => Math.min(images.length - 1, Math.max(0, i + dir)));
		},
		[images.length],
	);

	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
			if (e.key === 'ArrowLeft') go(-1);
			if (e.key === 'ArrowRight') go(1);
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [open, go, onClose]);

	const onDownload = useCallback(async () => {
		if (!att) return;
		try {
			const { blob, fileName } = await fetchChatMediaBlob(chatId, messageId, att.attachmentId);
			const name = fileName || att.originalFileName || 'download';
			const u = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = u;
			a.download = name;
			a.click();
			URL.revokeObjectURL(u);
		} catch {
			/* ignore */
		}
	}, [att, chatId, messageId]);

	const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
		touchStartX.current = e.targetTouches[0]?.clientX ?? null;
	};

	const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
		const start = touchStartX.current;
		touchStartX.current = null;
		if (start == null || images.length < 2) return;
		const end = e.changedTouches[0]?.clientX;
		if (end == null) return;
		const dx = end - start;
		if (dx > 56) go(-1);
		else if (dx < -56) go(1);
	};

	if (!open || images.length === 0) return null;

	const showNav = images.length > 1;
	const current = index + 1;
	const total = images.length;

	return createPortal(
		<div
			className="fixed inset-0 z-[200] flex flex-col bg-black"
			role="dialog"
			aria-modal="true"
			aria-label={t('chat.mediaViewerAria')}
			data-chat-media-lightbox="true"
			onPointerDown={(e) => e.stopPropagation()}
			onClick={(e) => e.stopPropagation()}
		>
			<header
				className="flex shrink-0 items-center justify-between gap-2 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-white/95"
				onClick={(e) => e.stopPropagation()}
			>
				<button
					type="button"
					onClick={onClose}
					className="rounded-full p-2.5 text-white hover:bg-white/10 active:bg-white/15"
					aria-label={t('chat.mediaViewerClose')}
				>
					<CloseIcon className="h-6 w-6" />
				</button>
				<span className="min-w-0 flex-1 text-center text-sm font-medium tabular-nums">
					{t('chat.mediaViewerPosition', { current, total })}
				</span>
				<button
					type="button"
					onClick={() => void onDownload()}
					className="shrink-0 rounded-full px-3 py-2 text-sm font-medium text-sky-300 hover:bg-white/10 hover:text-sky-200"
				>
					{t('chat.mediaDownload')}
				</button>
			</header>

			<div
				className="relative flex min-h-0 flex-1 items-center justify-center pb-[max(0.5rem,env(safe-area-inset-bottom))]"
				onClick={onClose}
				onTouchStart={onTouchStart}
				onTouchEnd={onTouchEnd}
			>
				{showNav && (
					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation();
							go(-1);
						}}
						className="absolute left-1 z-10 rounded-full p-3 text-white hover:bg-white/10 disabled:opacity-30 sm:left-2"
						disabled={index <= 0}
						aria-label={t('chat.mediaViewerPrev')}
					>
						<ChevronLeftIcon className="h-9 w-9 sm:h-10 sm:w-10" />
					</button>
				)}
				{showNav && (
					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation();
							go(1);
						}}
						className="absolute right-1 z-10 rounded-full p-3 text-white hover:bg-white/10 disabled:opacity-30 sm:right-2"
						disabled={index >= images.length - 1}
						aria-label={t('chat.mediaViewerNext')}
					>
						<ChevronRightIcon className="h-9 w-9 sm:h-10 sm:w-10" />
					</button>
				)}

				<div
					className="flex max-h-full max-w-full items-center justify-center px-14 sm:px-20"
					onClick={(e) => e.stopPropagation()}
					role="presentation"
				>
					{loadState === 'loading' && (
						<div className="flex h-48 w-48 items-center justify-center">
							<span className="h-10 w-10 animate-spin rounded-full border-2 border-white/30 border-t-white" />
						</div>
					)}
					{loadState === 'error' && (
						<p className="max-w-xs px-4 text-center text-sm text-white/80">
							{att?.originalFileName ?? t('chat.mediaViewerLoadError')}
						</p>
					)}
					{loadState === 'ready' && url && (
						<img
							src={url}
							alt=""
							draggable={false}
							className="max-h-[calc(100dvh-5.5rem)] max-w-[min(100vw-2rem,100%)] object-contain select-none"
						/>
					)}
				</div>
			</div>
		</div>,
		document.body,
	);
}
