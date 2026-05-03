import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchChatMediaBlob } from '@/entities/api/chatMedia';
import type { MessageAttachment } from '@/entities/message/types/message.types';

type Props = {
	chatId: string;
	messageId: string;
	attachments: MessageAttachment[];
	isMine: boolean;
};

function MediaImage({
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

	if (failed) {
		return (
			<div className="rounded-lg bg-black/10 px-2 py-3 text-center text-xs dark:bg-black/25">
				{att.originalFileName}
			</div>
		);
	}
	if (!url) {
		return (
			<div className="flex h-32 items-center justify-center rounded-lg bg-black/10 dark:bg-black/25">
				<span className="h-6 w-6 animate-spin rounded-full border-2 border-white/40 border-t-white/90" />
			</div>
		);
	}

	const ring = isMine ? 'ring-white/20' : 'ring-black/10 dark:ring-white/10';

	return (
		<a
			href={url}
			download={att.originalFileName}
			target="_blank"
			rel="noreferrer"
			className={`block overflow-hidden rounded-lg ring-1 ${ring}`}
		>
			<img src={url} alt="" className="max-h-60 w-full object-cover object-center" />
		</a>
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
			onClick={() => void onDownload()}
			disabled={busy}
			className={`flex w-full min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${tone} disabled:opacity-50`}
		>
			<span className="min-w-0 flex-1 truncate">{att.originalFileName}</span>
			<span className="shrink-0 text-xs opacity-80">{busy ? '…' : t('chat.mediaDownload')}</span>
		</button>
	);
}

export function MessageAttachments({ chatId, messageId, attachments, isMine }: Props) {
	if (!attachments?.length) return null;

	return (
		<div className="mb-2 flex flex-col gap-2">
			{attachments.map((att) => {
				const isImage = att.contentType.startsWith('image/');
				return isImage ? (
					<MediaImage key={att.attachmentId} chatId={chatId} messageId={messageId} att={att} isMine={isMine} />
				) : (
					<DownloadLink key={att.attachmentId} chatId={chatId} messageId={messageId} att={att} isMine={isMine} />
				);
			})}
		</div>
	);
}
