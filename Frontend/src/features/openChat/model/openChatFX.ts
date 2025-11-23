import { createEffect } from 'effector';
import { router } from '../../../app/providers/router.instance';
import { createChat, getChats } from '../../../shared/api/chat';
import { chatsRefreshed } from '../../../entities/chat/model/store';

export const openChatFx = createEffect<{ personId: string }, void>(async ({ personId }) => {
	const chatsResponse = await getChats();
	const privateChats = chatsResponse?.data?.privateChats ?? [];

	let chat = privateChats.find((c: any) => c.targetPersonId === personId);

	if (!chat) {
		const created = await createChat({ participantId: personId });
		chat = { chatId: created.data.chatId, targetPersonId: personId };

		chatsRefreshed();
	}

	router.navigate({ to: '/', search: { chatId: chat.chatId } });
});
