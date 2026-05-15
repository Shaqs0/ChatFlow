import { createEffect, sample } from 'effector';
import { forwardChatMessage } from '@/entities/api/chatMessagesExtended';
import { queryClient } from '@/app/providers/QueryClient';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { refreshSidebarForChat } from '@/entities/chat/model/store';
import { closeForwardDraft } from './forwardDraft';

export type ForwardMessageParams = {
	fromChatId: string;
	messageId: string;
	toChatId: string;
	/** Комментарий к пересылке (только для несекретных целевых чатов на клиенте). */
	comment?: string;
};

export const forwardMessageFx = createEffect<ForwardMessageParams, void>(async (params) => {
	const comment = params.comment?.trim();
	await forwardChatMessage(params.fromChatId, params.messageId, {
		toChatId: params.toChatId,
		message: comment ? { text: comment } : undefined,
	});
});

sample({
	clock: forwardMessageFx.done,
	target: closeForwardDraft,
});

forwardMessageFx.done.watch(({ params }) => {
	void queryClient.invalidateQueries({ queryKey: chatQueryKeys.list() });
	refreshSidebarForChat(params.toChatId);
});
