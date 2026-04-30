import { createStore, createEvent } from 'effector';
import type { Message } from '../types/message.types';

export const setMessages = createEvent<Message[]>();
export const prependMessages = createEvent<Message[]>();
export const addMessage = createEvent<Message>();
export const updateMessage = createEvent<Partial<Message> & { messageId: string }>();
export const replaceMessageId = createEvent<{ oldId: string; newId: string }>();
export const dropMessage = createEvent<{ chatId: string; messageId: string }>();
export const clearChatMessages = createEvent<{ chatId: string }>();
export const rewriteChatId = createEvent<{ oldChatId: string; newChatId: string }>();

export const $messages = createStore<Message[]>([])
	.on(setMessages, (_, messages) => messages)
	.on(prependMessages, (state, messages) => [...state, ...messages])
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
		return state.map((msg) =>
			msg.messageId === oldId ? { ...msg, messageId: newId } : msg
		);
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
