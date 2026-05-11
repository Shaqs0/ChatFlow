import type {
	FetchMessagesResponse,
	Message,
	MessagesResponse,
	SendMessageRequest,
} from '../../entities/message/types/message.types';
import { api } from '../../shared/api/baseQuery';
import { normalizeMessage } from '../message/model/normalizeMessage';

export async function getChats() {
	const res = await api.get('/chats');
	return res.data;
}

export async function getChatMessages(
	chatId: string,
	limit = 30,
	offset = 0
): Promise<FetchMessagesResponse> {
	const res = await api.get(`/chats/${chatId}/messages`, {
		params: { limit, offset },
	});

	type ChatMessagesPayload = {
		messages?: Array<Record<string, unknown>>;
		items?: Array<Record<string, unknown>>;
		pagination?: FetchMessagesResponse['pagination'];
	};

	const root = res.data as MessagesResponse | { data?: ChatMessagesPayload };
	const data = (root as { data?: ChatMessagesPayload }).data ?? (root as ChatMessagesPayload);
	const rawMessages: Array<Record<string, unknown>> = data.messages ?? data.items ?? [];
	const messages = rawMessages.map(normalizeMessage);

	return {
		messages,
		pagination: data.pagination ?? {
			totalCount: messages.length,
			returnedCount: messages.length,
			limit,
			offset,
			nextOffset: offset,
		},
	};
}

export async function createChat(payload: { participantId: string }) {
	const res = await api.post('/chats/private', payload);
	return res.data;
}

/**
 * Конвертирует существующий личный чат с participantId в секретный (E2E).
 * Возвращает новый chatId — бэкенд создаёт новый id, прежнюю историю удаляет.
 */
export async function createSecretPrivateChat(payload: { participantId: string }): Promise<{
	chatId: string;
}> {
	const res = await api.post('/chats/secret', payload);
	const chatId = res?.data?.data?.chatId as string | undefined;
	if (!chatId) {
		throw new Error('createSecretPrivateChat: missing chatId in response');
	}
	return { chatId };
}


export async function sendChatMessage(chatId: string, body: SendMessageRequest): Promise<Message> {
	/** Бэк требует strict-shape: text всегда, signature/keys — только в секретных чатах. */
	const payload: SendMessageRequest = { text: body.text };
	if (body.signature) payload.signature = body.signature;
	if (body.keys && Object.keys(body.keys).length > 0) payload.keys = body.keys;

	const res = await api.post(`/chats/${encodeURIComponent(chatId)}/messages`, payload);
	const root = res.data as {
		data?: { message?: unknown; Message?: unknown };
		message?: unknown;
	};
	const raw =
		root?.data?.message ??
		(root?.data as { Message?: unknown } | undefined)?.Message ??
		root?.message;
	if (!raw || typeof raw !== 'object') {
		throw new Error('sendChatMessage: ответ API без поля message');
	}
	return normalizeMessage(raw as Record<string, unknown>);
}