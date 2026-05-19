import type { Message } from '@/entities/message/types/message.types';

const REPLY_PREVIEW_MAX = 160;

export function truncateReplyPreview(text: string): string {
	const x = text.replace(/\s+/g, ' ').trim();
	if (!x) return '';
	return x.length > REPLY_PREVIEW_MAX ? `${x.slice(0, REPLY_PREVIEW_MAX)}…` : x;
}

export function replyPreviewLine(msg: Message): string {
	const raw = msg.text?.trim();
	if (raw) return truncateReplyPreview(raw);
	const att = msg.attachments?.[0];
	const name = att?.originalFileName?.trim();
	if (name) return truncateReplyPreview(name);
	return '';
}
