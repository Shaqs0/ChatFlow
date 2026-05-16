import { createEffect, createEvent, sample } from 'effector';
import { editMessageApi } from '../api/editMessageApi';
import { updateMessage } from '../../../entities/message/model/store';
import type { Message } from '../../../entities/message/types/message.types';
import { encryptForChat } from '@/entities/crypto/encryptForChat';
import { $auth } from '@/features/auth/model/auth';
import i18n from 'i18next';
import { getAuthErrorMessage } from '@/shared/lib/getAuthErrorMessage';
import { refreshSidebarLastMessage } from '@/entities/chat/model/store';

export type EditMessageInput =
	| { kind: 'plain'; chatId: string; messageId: string; text: string }
	| {
		kind: 'secret-private';
		chatId: string;
		messageId: string;
		text: string;
		peerPersonId: string;
	}
	| { kind: 'secret-group'; chatId: string; messageId: string; text: string };

export const editMessage = createEvent<EditMessageInput>();

type EditMessageFxParams = EditMessageInput & { myPersonId: string };

export const editMessageFx = createEffect<EditMessageFxParams, Message>(async (params) => {
	if (params.kind === 'plain') {
		return await editMessageApi({
			chatId: params.chatId,
			messageId: params.messageId,
			text: params.text,
		});
	}
	const enc =
		params.kind === 'secret-private'
			? await encryptForChat({
				kind: 'private',
				peerPersonId: params.peerPersonId,
				myPersonId: params.myPersonId,
				plaintext: params.text,
			})
			: await encryptForChat({
					kind: 'group',
					chatId: params.chatId,
					plaintext: params.text,
					myPersonId: params.myPersonId,
				});

	return await editMessageApi({
		chatId: params.chatId,
		messageId: params.messageId,
		text: enc.text,
		signature: enc.signature,
		keys: enc.keys,
	});
});

sample({
	clock: editMessage,
	fn: ({ messageId, text }) => ({
		messageId,
		text,
		messageType: 'Updated' as const,
		updated: new Date().toISOString(),
		pending: true,
		error: false,
		errorMessage: undefined,
	}),
	target: updateMessage,
});

sample({
	clock: editMessageFx.doneData,
	source: editMessage,
	fn: (input, message) => {
		const looksEncryptedFromKind =
			input.kind === 'secret-private' || input.kind === 'secret-group';
		const looksEncrypted =
			looksEncryptedFromKind ||
			(!!message.keys && Object.keys(message.keys).length > 0 && !!message.signature);
		return {
			messageId: message.messageId,
			/** В E2E ответ сервера — ciphertext, в стор кладём оригинал, введённый пользователем. */
			text: looksEncrypted ? input.text : message.text,
			pending: false,
			error: false,
			errorMessage: undefined,
			messageType: 'Updated' as const,
			updated: message.updated,
			...(message.attachments !== undefined ? { attachments: message.attachments } : {}),
		};
	},
	target: updateMessage,
});

sample({
	clock: editMessageFx.fail,
	fn: ({ params, error }) => ({
		messageId: params.messageId,
		pending: false,
		error: true,
		errorMessage: getAuthErrorMessage(error, i18n.t.bind(i18n), i18n.language),
	}),
	target: updateMessage,
});

sample({
	clock: editMessage,
	source: $auth,
	filter: (auth) => !!auth?.personId,
	fn: (auth, input) => ({ ...input, myPersonId: auth!.personId }) satisfies EditMessageFxParams,
	target: editMessageFx,
});

editMessageFx.done.watch(({ params }) => {
	refreshSidebarLastMessage(params.chatId);
});
