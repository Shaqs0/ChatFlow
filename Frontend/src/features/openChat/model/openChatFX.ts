import { createEffect } from 'effector';
import { ROUTES } from '../../../shared/config/routes';
import { router } from '../../../app/providers/router.instance';
import { createChat, getChats } from '../../chat/api/chatApi';


export const openChatFx = createEffect<{ personId: string }, void>(async ({ personId }) => {
	const chatsResponse = await getChats();
	const privateChats = chatsResponse?.data?.privateChats ?? [];

	let chat = privateChats.find((c: any) => c.targetPersonId === personId);

	if (!chat) {
		const created = await createChat({ participantId: personId });
		chat = { chatId: created.data.chatId, targetPersonId: personId };
	}

	router.navigate({ 
		to: ROUTES.chat(chat.chatId),
	});
});
