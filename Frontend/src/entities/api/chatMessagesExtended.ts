import { api } from '@/shared/api/baseQuery';
import type { Message, SendMessageRequest } from '@/entities/message/types/message.types';
import { normalizeMessage } from '@/entities/message/model/normalizeMessage';

type ApiRoot = {
	data?: { message?: unknown; Message?: unknown } | unknown;
	message?: unknown;
	successfully?: boolean;
};

function looksLikeRawMessageRecord(o: Record<string, unknown>): boolean {
	if (o.message != null && typeof o.message === 'object') return false;
	if (o.Message != null && typeof o.Message === 'object') return false;
	const id = o.messageId ?? o.MessageId;
	return typeof id === 'string' && id.trim().length > 0;
}

export function unwrapMessage(root: ApiRoot): Message {
	const inner =
		root?.data != null && typeof root.data === 'object' && !Array.isArray(root.data)
			? (root.data as Record<string, unknown>)
			: null;

	let raw: unknown;
	if (inner) {
		const nested = inner.message ?? inner.Message;
		if (nested != null && typeof nested === 'object' && !Array.isArray(nested)) {
			raw = nested;
		} else if (looksLikeRawMessageRecord(inner)) {
			raw = inner;
		}
	}
	if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) {
		raw = root?.message;
	}
	if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) {
		throw new Error('API response without message');
	}
	return normalizeMessage(raw as Record<string, unknown>);
}

export async function fetchChatMessageById(chatId: string, messageId: string): Promise<Message> {
	const { data } = await api.get<ApiRoot>(
		`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}`,
	);
	return unwrapMessage(data as ApiRoot);
}

export async function sendReplyChatMessage(
	chatId: string,
	replyToMessageId: string,
	body: SendMessageRequest,
): Promise<Message> {
	const payload: SendMessageRequest = { text: body.text };
	if (body.signature) payload.signature = body.signature;
	if (body.keys && Object.keys(body.keys).length > 0) payload.keys = body.keys;

	const res = await api.post<ApiRoot>(
		`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(replyToMessageId)}/reply`,
		payload,
	);
	return unwrapMessage(res.data as ApiRoot);
}

export type ForwardMessagePayload = {
	toChatId: string;
	message?: SendMessageRequest;
};

export async function forwardChatMessage(
	fromChatId: string,
	messageId: string,
	payload: ForwardMessagePayload,
): Promise<void> {
	const body: { toChatId: string; message?: SendMessageRequest } = {
		toChatId: payload.toChatId,
	};
	if (payload.message) {
		const m: SendMessageRequest = { text: payload.message.text };
		if (payload.message.signature) m.signature = payload.message.signature;
		if (payload.message.keys && Object.keys(payload.message.keys).length > 0) m.keys = payload.message.keys;
		body.message = m;
	}

	const res = await api.post<ApiRoot>(
		`/chats/${encodeURIComponent(fromChatId)}/messages/${encodeURIComponent(messageId)}/forward`,
		body,
	);
	try {
		unwrapMessage(res.data as ApiRoot);
	} catch {
		/** Успешный HTTP — пересылка сохранена; не блокируем пользователя из‑за расхождения формы ответа с send/reply. */
	}
}
