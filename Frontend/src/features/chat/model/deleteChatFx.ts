import { createEffect, createEvent, sample } from 'effector';
import { deleteChatForMe, deleteChatForAll, clearChatHistory, type DeleteChatParams } from '../api/deleteChatApi';
import { chatsRefreshed } from '../../../entities/chat/model/store';
import { router } from '@/app/providers/router.instance';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';

function handleChatMutationSuccess(chatId: string) {
	chatsRefreshed();

	const currentChatId = getChatIdFromSearch(router.state.location.search);
	if (currentChatId === chatId) {
		router.navigate({ to: '/' });
	}
}

export const deleteChatForMeRequested = createEvent<DeleteChatParams>();
export const deleteChatForAllRequested = createEvent<DeleteChatParams>();
export const clearChatHistoryRequested = createEvent<DeleteChatParams>();

export const deleteChatForMeFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	const result = await deleteChatForMe({ chatId });

	if (result.successfully) {
		handleChatMutationSuccess(chatId);
	}

	return result;
});

export const deleteChatForAllFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	const result = await deleteChatForAll({ chatId });

	if (result.successfully) {
		handleChatMutationSuccess(chatId);
	}

	return result;
});

export const clearChatHistoryFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	const result = await clearChatHistory({ chatId });

	if (result.successfully) {
		handleChatMutationSuccess(chatId);
	}

	return result;
});

sample({
	clock: deleteChatForMeRequested,
	target: deleteChatForMeFx,
});

sample({
	clock: deleteChatForAllRequested,
	target: deleteChatForAllFx,
});

sample({
	clock: clearChatHistoryRequested,
	target: clearChatHistoryFx,
});
