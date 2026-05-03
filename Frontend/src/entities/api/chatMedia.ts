import { api } from '@/shared/api/baseQuery';
import type { ApiResponse } from '@/entities/types/common';
import type { Message, MessageAttachment } from '@/entities/message/types/message.types';
import { normalizeMessage } from '@/entities/message/model/normalizeMessage';

export type PostChatMediaParams = {
	text?: string;
	files: File[];
	signature?: string;
	keys?: string;
};

export async function postChatMediaMessage(chatId: string, params: PostChatMediaParams): Promise<Message> {
	const { data } = await api.post<ApiResponse<{ message: Message }>>(
		`/chats/${encodeURIComponent(chatId)}/messages/media`,
		(() => {
			const form = new FormData();
			form.append('text', params.text ?? '');
			for (const file of params.files) {
				form.append('files', file);
			}
			if (params.signature) form.append('signature', params.signature);
			if (params.keys) form.append('keys', params.keys);
			return form;
		})(),
	);
	const inner = data.data as { message?: Message } | Message | undefined;
	const raw =
		inner && typeof inner === 'object' && 'message' in inner
			? (inner as { message: Message }).message
			: (inner as Message | undefined);
	if (!raw || typeof raw.messageId !== 'string') {
		throw new Error('Media message not returned from API');
	}
	return normalizeMessage(raw as Message);
}

export async function fetchChatMediaBlob(
	chatId: string,
	messageId: string,
	attachmentId: string,
): Promise<{ blob: Blob; contentType: string; fileName?: string }> {
	const url = `/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/media/${encodeURIComponent(attachmentId)}`;
	const res = await api.get(url, { responseType: 'blob' });
	const contentType = (res.headers['content-type'] as string | undefined) ?? 'application/octet-stream';
	if (contentType.includes('application/json')) {
		const text = await (res.data as Blob).text();
		try {
			JSON.parse(text);
		} catch {
			/* ignore */
		}
		throw new Error('Media request failed');
	}
	let fileName: string | undefined;
	const cd = res.headers['content-disposition'] as string | undefined;
	if (cd) {
		const m = /filename\*?=(?:UTF-8'')?["']?([^"';]+)/i.exec(cd);
		if (m?.[1]) fileName = decodeURIComponent(m[1].replace(/["']/g, '').trim());
	}
	return { blob: res.data as Blob, contentType, fileName };
}

export async function replaceChatMediaAttachment(
	chatId: string,
	messageId: string,
	attachmentId: string,
	file: File,
): Promise<MessageAttachment> {
	const form = new FormData();
	form.append('file', file);
	const { data } = await api.put<ApiResponse<MessageAttachment>>(
		`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/media/${encodeURIComponent(attachmentId)}`,
		form,
	);
	const row = data.data;
	if (!row || typeof row.attachmentId !== 'string') {
		throw new Error('Attachment not returned from API');
	}
	return row;
}
