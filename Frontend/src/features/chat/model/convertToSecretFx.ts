import { createEffect } from 'effector';
import { createSecretPrivateChat } from '@/entities/api/chat';
import { clearChatMessages } from '@/entities/message/model/store';
import { chatsRefreshed } from '@/entities/chat/model/store';
import { router } from '@/app/providers/router.instance';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';

export type ConvertToSecretParams = {
	/** chatId исходного личного чата (для очистки локального стора и навигации). */
	chatId: string;
	/** personId собеседника — обязателен для бэкенд-ручки. */
	participantId: string;
};

export type ConvertToSecretResult = {
	/** chatId нового секретного чата. Может отличаться от исходного. */
	newChatId: string;
};

/**
 * Конвертирует личный чат в секретный.
 * Бэкенд:
 *  - удаляет историю старого чата;
 *  - переводит чат в SecretPrivate с новым chatId;
 *  - присылает WS-событие `migration-chat`, которое обрабатывается в `entities/lib/ws.ts`
 *    (очистка локальной истории по старому и новому id + редирект с открытого старого id).
 *
 * Здесь дополнительно подстраховываемся:
 *  - чистим локальный стор сообщений по обоим id (на случай гонки с WS);
 *  - инвалидируем список чатов;
 *  - редиректим на новый chatId, если пользователь стоит на старом.
 */
export const convertToSecretFx = createEffect<ConvertToSecretParams, ConvertToSecretResult>(
	async ({ chatId, participantId }) => {
		const { chatId: newChatId } = await createSecretPrivateChat({ participantId });

		clearChatMessages({ chatId });
		if (newChatId !== chatId) {
			clearChatMessages({ chatId: newChatId });
		}
		chatsRefreshed();

		const currentChatId = getChatIdFromSearch(router.state.location.search);
		if (currentChatId === chatId && newChatId !== chatId) {
			router.navigate({ to: '/', search: { chatId: newChatId } });
		}

		return { newChatId };
	},
);
