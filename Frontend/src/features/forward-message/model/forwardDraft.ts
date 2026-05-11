import { createStore, createEvent } from 'effector';

export type ForwardDraft = {
	fromChatId: string;
	messageId: string;
};

export const $forwardDraft = createStore<ForwardDraft | null>(null);

export const openForwardDraft = createEvent<ForwardDraft>();
export const closeForwardDraft = createEvent();

$forwardDraft.on(openForwardDraft, (_, p) => p).on(closeForwardDraft, () => null);
