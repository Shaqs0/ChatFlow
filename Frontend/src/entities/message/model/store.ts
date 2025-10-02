import { createStore, createEvent } from 'effector';
import type { Message } from '../types/message.types';

export const setMessages = createEvent<Message[]>();
export const prependMessages = createEvent<Message[]>();
export const addMessage = createEvent<Message>();
export const updateMessage = createEvent<Partial<Message> & { messageId: string }>();

export const $messages = createStore<Message[]>([])
	.on(setMessages, (_, messages) => messages)
	.on(prependMessages, (state, messages) => [...messages, ...state])
	.on(addMessage, (state, message) => {
		// избегаем дублирования
		if (state.some((m) => m.messageId === message.messageId)) return state;
		return [...state, message];
	})
	.on(updateMessage, (state, patch) =>
		state.map((msg) =>
			msg.messageId === patch.messageId ? { ...msg, ...patch } : msg
		)
	);
	

export const $messagesLoading = createStore(false);
export const setMessagesLoading = createEvent<boolean>();
$messagesLoading.on(setMessagesLoading, (_, v) => v);
