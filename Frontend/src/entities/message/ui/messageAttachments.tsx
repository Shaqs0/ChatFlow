import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchChatMediaBlob } from '@/entities/api/chatMedia';
import { CHAT_MEDIA_MAX_FILES } from '@/shared/config/chatMediaConstants';
import type { MessageAttachment } from '@/entities/message/types/message.types';
import { ChatMessageMediaLightbox } from './chatMessageMediaLightbox';

type Props = {
	chatId: string;
	messageId: string;
	attachments: MessageAttachment[];
	isMine: boolean;
};

type ImageLayout = 'single' | 'grid';

function MediaImage({
	chatId,
	messageId,
	att,
	isMine,
	layout,
	onOpenPreview,
}: {
	chatId: string;
	messageId: string;
	att: MessageAttachment;
	isMine: boolean;
	layout: ImageLayout;
	onOpenPreview: () => void;
}) {
	const { t } = useTranslation();
	const [url, setUrl] = useState<string | null>(null);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		let objectUrl: string | null = null;
		let cancelled = false;
		(async () => {
			try {
				const { blob } = await fetchChatMediaBlob(chatId, messageId, att.attachmentId);
				if (cancelled) return;
				objectUrl = URL.createObjectURL(blob);
				setUrl(objectUrl);
			} catch {
				if (!cancelled) setFailed(true);
			}
		})();
		return () => {
			cancelled = true;
			if (objectUrl) URL.revokeObjectURL(objectUrl);
		};
	}, [chatId, messageId, att.attachmentId]);

	const cellFrame = layout === 'grid' ? 'min-h-0 w-full flex-1' : 'block w-full';

	if (failed) {
		return (
			<div
				className={`rounded-lg bg-black/10 px-2 py-3 text-center text-xs dark:bg-black/25 ${cellFrame} ${layout === 'grid' ? 'flex items-center justify-center' : ''
					}`}
			>
				{att.originalFileName}
			</div>
		);
	}
	if (!url) {
		return (
			<div
				className={`flex items-center justify-center rounded-lg bg-black/10 dark:bg-black/25 ${cellFrame} ${layout === 'grid' ? '' : 'h-32'
					}`}
			>
				<span className="h-6 w-6 animate-spin rounded-full border-2 border-white/40 border-t-white/90" />
			</div>
		);
	}

	const ring = isMine ? 'ring-white/20' : 'ring-black/10 dark:ring-white/10';

	return (
		<button
			type="button"
			onClick={(e) => {
				e.stopPropagation();
				onOpenPreview();
			}}
			onPointerDown={(e) => e.stopPropagation()}
			aria-label={t('chat.mediaViewerOpen')}
			className={`${cellFrame} block h-full w-full cursor-zoom-in overflow-hidden rounded-lg p-0 text-left ring-1 ${ring}`}
		>
			<img
				src={url}
				alt=""
				className={
					layout === 'grid'
						? 'pointer-events-none h-full w-full object-cover object-center'
						: 'pointer-events-none max-h-60 w-full object-cover object-center'
				}
			/>
		</button>
	);
}

function DownloadLink({
	chatId,
	messageId,
	att,
	isMine,
}: {
	chatId: string;
	messageId: string;
	att: MessageAttachment;
	isMine: boolean;
}) {
	const { t } = useTranslation();
	const [busy, setBusy] = useState(false);

	const onDownload = useCallback(async () => {
		setBusy(true);
		try {
			const { blob, fileName } = await fetchChatMediaBlob(chatId, messageId, att.attachmentId);
			const name = fileName || att.originalFileName || 'download';
			const u = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = u;
			a.download = name;
			a.click();
			URL.revokeObjectURL(u);
		} finally {
			setBusy(false);
		}
	}, [chatId, messageId, att.attachmentId, att.originalFileName]);

	const tone = isMine
		? 'bg-white/15 text-white hover:bg-white/25'
		: 'bg-black/10 text-slate-900 hover:bg-black/[0.14] dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15';

	return (
		<button
			type="button"
			onClick={(e) => {
				e.stopPropagation();
				void onDownload();
			}}
			onPointerDown={(e) => e.stopPropagation()}
			disabled={busy}
			className={`flex w-full min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${tone} disabled:opacity-50`}
		>
			<span className="min-w-0 flex-1 truncate">{att.originalFileName}</span>
			<span className="shrink-0 text-xs opacity-80">{busy ? '…' : t('chat.mediaDownload')}</span>
		</button>
	);
}

type AttachmentChunk =
	| { kind: 'images'; items: MessageAttachment[] }
	| { kind: 'file'; item: MessageAttachment };

function chunkAttachmentsForLayout(attachments: MessageAttachment[]): AttachmentChunk[] {
	const chunks: AttachmentChunk[] = [];
	let imageRun: MessageAttachment[] = [];

	const flushImages = () => {
		if (imageRun.length === 0) return;
		chunks.push({ kind: 'images', items: imageRun });
		imageRun = [];
	};

	for (const att of attachments) {
		if (att.contentType.startsWith('image/')) {
			imageRun.push(att);
		} else {
			flushImages();
			chunks.push({ kind: 'file', item: att });
		}
	}
	flushImages();
	return chunks;
}


function albumGridColumnCount(imageCount: number): number {
	if (imageCount <= 1) return 1;
	if (imageCount === 2) return 2;
	if (imageCount <= 4) return 2;
	return 3;
}

export function MessageAttachments({ chatId, messageId, attachments, isMine }: Props) {
	const { t } = useTranslation();
	const [viewer, setViewer] = useState<{ images: MessageAttachment[]; start: number } | null>(null);

	if (!attachments?.length) return null;

	const chunks = chunkAttachmentsForLayout(attachments);

	return (
		<div className="mb-2 flex min-w-0 flex-col gap-2">
			{chunks.map((chunk, chunkIndex) => {
				if (chunk.kind === 'file') {
					return (
						<DownloadLink
							key={`f-${chunk.item.attachmentId}-${chunkIndex}`}
							chatId={chatId}
							messageId={messageId}
							att={chunk.item}
							isMine={isMine}
						/>
					);
				}

				const { items } = chunk;
				const totalImages = items.length;
				const overflowImages = totalImages > CHAT_MEDIA_MAX_FILES;
				const visibleImages = overflowImages ? items.slice(0, CHAT_MEDIA_MAX_FILES) : items;
				const n = visibleImages.length;

				if (n === 1) {
					return (
						<div key={items[0]!.attachmentId} className="min-w-0">
							<MediaImage
								chatId={chatId}
								messageId={messageId}
								att={visibleImages[0]!}
								isMine={isMine}
								layout="single"
								onOpenPreview={() => setViewer({ images: visibleImages, start: 0 })}
							/>
							{overflowImages ? (
								<p className="mt-1 text-center text-[11px] text-slate-500 dark:text-slate-400">
									{t('chat.mediaImagesOverflowHint', {
										shown: CHAT_MEDIA_MAX_FILES,
										total: totalImages,
									})}
								</p>
							) : null}
						</div>
					);
				}

				const cols = albumGridColumnCount(n);

				return (
					<div key={`album-${items[0]!.attachmentId}-${chunkIndex}`} className="min-w-0">
						<div
							className="grid min-w-0 gap-1.5 sm:gap-2"
							style={{
								gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
							}}
						>
							{visibleImages.map((att, imgIndex) => (
								<div
									key={att.attachmentId}
									className="flex aspect-square min-h-0 min-w-0 flex-col overflow-hidden rounded-lg"
								>
									<MediaImage
										chatId={chatId}
										messageId={messageId}
										att={att}
										isMine={isMine}
										layout="grid"
										onOpenPreview={() => setViewer({ images: visibleImages, start: imgIndex })}
									/>
								</div>
							))}
						</div>
						{overflowImages ? (
							<p className="mt-1 text-center text-[11px] text-slate-500 dark:text-slate-400">
								{t('chat.mediaImagesOverflowHint', {
									shown: CHAT_MEDIA_MAX_FILES,
									total: totalImages,
								})}
							</p>
						) : null}
					</div>
				);
			})}
			{viewer ? (
				<ChatMessageMediaLightbox
					open
					images={viewer.images}
					chatId={chatId}
					messageId={messageId}
					initialIndex={viewer.start}
					onClose={() => setViewer(null)}
				/>
			) : null}
		</div>
	);
}
