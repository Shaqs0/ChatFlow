import { api } from '@/shared/api/baseQuery';
import type { Message, SendMessageRequest } from '@/entities/message/types/message.types';
import { normalizeMessage } from '@/entities/message/model/normalizeMessage';

type ApiRoot = {
	data?: { message?: unknown; Message?: unknown } | unknown;
	message?: unknown;
	successfully?: boolean;
};

function unwrapMessage(root: ApiRoot): Message {
	const inner = root?.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null;
	const raw =
		inner?.message ??
		inner?.Message ??
		(root?.data as { message?: unknown } | undefined)?.message ??
		(root?.data as { Message?: unknown } | undefined)?.Message ??
		root?.message;
	if (!raw || typeof raw !== 'object') {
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
