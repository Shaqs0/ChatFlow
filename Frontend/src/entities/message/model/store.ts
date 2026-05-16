import { createStore, createEvent } from 'effector';
import type { Message } from '../types/message.types';

/** Сливает две записи с одним `messageId` (гонка WS + reconcile при медиа). */
function mergeSameIdMessages(a: Message, b: Message): Message {
	const richer = (a.attachments?.length ?? 0) >= (b.attachments?.length ?? 0) ? a : b;
	const leaner = richer === a ? b : a;
	return {
		...leaner,
		...richer,
		text: richer.text?.trim() || leaner.text?.trim() || '',
		attachments: richer.attachments?.length ? richer.attachments : leaner.attachments,
		pending: Boolean(richer.pending && leaner.pending),
		error: Boolean(richer.error || leaner.error),
		errorMessage: richer.errorMessage ?? leaner.errorMessage,
	};
}

/** Убирает дубликаты `messageId`, сохраняя порядок первого вхождения. */
function dedupeMessagesByMessageId(state: Message[]): Message[] {
	const buckets = new Map<string, Message[]>();
	for (const m of state) {
		const arr = buckets.get(m.messageId) ?? [];
		arr.push(m);
		buckets.set(m.messageId, arr);
	}
	const out: Message[] = [];
	const seen = new Set<string>();
	for (const m of state) {
		if (seen.has(m.messageId)) continue;
		seen.add(m.messageId);
		const group = buckets.get(m.messageId)!;
		out.push(
			group.length === 1
				? group[0]!
				: group.slice(1).reduce((acc, m) => mergeSameIdMessages(acc, m), group[0]!),
		);
	}
	return out;
}

/** Один элемент на messageId — иначе гонки fetch/WS дают дубли и React ругается на key. Порядок: первое в списке. */
function uniqByMessageIdPreserveOrder(messages: Message[]): Message[] {
	const seen = new Set<string>();
	const out: Message[] = [];
	for (const m of messages) {
		if (seen.has(m.messageId)) continue;
		seen.add(m.messageId);
		out.push(m);
	}
	return out;
}

/** Дописать чанк в конец, пропуская уже существующие id (и повторы внутри входного массива). */
function appendChunkDedupeByMessageId(state: Message[], chunk: Message[]): Message[] {
	if (chunk.length === 0) return state;
	const seen = new Set(state.map((m) => m.messageId));
	const extra: Message[] = [];
	for (const m of chunk) {
		if (seen.has(m.messageId)) continue;
		seen.add(m.messageId);
		extra.push(m);
	}
	if (extra.length === 0) return state;
	return [...state, ...extra];
}

export const setMessages = createEvent<Message[]>();
export const prependMessages = createEvent<Message[]>();
export const addMessage = createEvent<Message>();
export const updateMessage = createEvent<Partial<Message> & { messageId: string }>();
export const replaceMessageId = createEvent<{ oldId: string; newId: string }>();
export const dropMessage = createEvent<{ chatId: string; messageId: string }>();
export const clearChatMessages = createEvent<{ chatId: string }>();
export const rewriteChatId = createEvent<{ oldChatId: string; newChatId: string }>();

export const $messages = createStore<Message[]>([])
	.on(setMessages, (_, messages) => uniqByMessageIdPreserveOrder(messages))
	.on(prependMessages, (state, incoming) => appendChunkDedupeByMessageId(state, incoming))
	.on(addMessage, (state, message) => {
		if (!message || !message.messageId) return state;
		if (state.some((m) => m.messageId === message.messageId)) return state;
		return [message, ...state];
	})

	.on(updateMessage, (state, patch) => {
		if (!patch?.messageId) return state;
		return state.map((msg) =>
			msg.messageId === patch.messageId ? { ...msg, ...patch } : msg
		);
	})

	.on(replaceMessageId, (state, { oldId, newId }) => {
		const mapped = state.map((msg) =>
			msg.messageId === oldId ? { ...msg, messageId: newId } : msg
		);
		/* После смены tempId → serverId может остаться «пустое» сообщение с WS и полное с reconcile. */
		return dedupeMessagesByMessageId(mapped);
	})
	.on(dropMessage, (state, { chatId, messageId }) =>
		state.filter((m) => !(m.chatId === chatId && m.messageId === messageId)),
	)
	.on(clearChatMessages, (state, { chatId }) => state.filter((m) => m.chatId !== chatId))
	.on(rewriteChatId, (state, { oldChatId, newChatId }) =>
		state.map((m) => (m.chatId === oldChatId ? { ...m, chatId: newChatId } : m)),
	);


export const $messagesLoading = createStore(false);
export const setMessagesLoading = createEvent<boolean>();
$messagesLoading.on(setMessagesLoading, (_, v) => v);
