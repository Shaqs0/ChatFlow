import { createStore, createEvent } from 'effector';

export type ReplyDraft = {
	chatId: string;
	messageId: string;
	senderId: string;
	textPreview: string;
};

export const $replyDraft = createStore<ReplyDraft | null>(null);

export const setReplyDraft = createEvent<ReplyDraft>();
export const clearReplyDraft = createEvent();

$replyDraft.on(setReplyDraft, (_, p) => p).on(clearReplyDraft, () => null);
