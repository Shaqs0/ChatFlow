import { createEffect } from 'effector';
import { fetchChatsList } from '@/entities/chat/api/chatsListApi';
import { isGroupChatListItem, type PrivateChatListItem } from '@/entities/chat/model/chatList.types';
import { createChat } from '@/entities';
import { chatsRefreshed } from '@/entities/chat/model/store';
import { router } from '@/app/providers/router.instance';

export const openChatFx = createEffect<{ personId: string }, void>(async ({ personId }) => {
	const allChats = await fetchChatsList();
	const privateChats = allChats.filter((c): c is PrivateChatListItem => !isGroupChatListItem(c));

	let chat: PrivateChatListItem | undefined = privateChats.find((c) => c.targetPersonId === personId);

	if (!chat) {
		const created = await createChat({ participantId: personId });
		chat = { chatId: created.data.chatId, targetPersonId: personId };

		chatsRefreshed();
	}

	router.navigate({ to: '/', search: { chatId: chat.chatId } });
});
