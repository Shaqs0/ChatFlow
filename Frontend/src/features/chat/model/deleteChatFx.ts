import { createEffect, createEvent, sample } from 'effector';
import {
	deleteChatForMe,
	deleteChatForAll,
	clearChatHistory,
	clearChatHistoryForAll,
	type DeleteChatParams,
} from '../api/deleteChatApi';
import { chatsRefreshed } from '../../../entities/chat/model/store';
import { router } from '@/app/providers/router.instance';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';

function handleChatMutationSuccess(chatId: string) {
	chatsRefreshed();

	const currentChatId = getChatIdFromSearch(router.state.location.search);
	if (currentChatId === chatId) {
		router.navigate({ to: '/', search: {} });
	}
}

function handleChatMutationFailure(chatId: string, error: unknown) {
	const status = (error as { response?: { status?: number } })?.response?.status;
	if (status === 403 || status === 404) {
		const currentChatId = getChatIdFromSearch(router.state.location.search);
		if (currentChatId === chatId) {
			router.navigate({ to: '/', search: {} });
		}
		chatsRefreshed();
	}
}

export const deleteChatForMeRequested = createEvent<DeleteChatParams>();
export const deleteChatForAllRequested = createEvent<DeleteChatParams>();
export const clearChatHistoryRequested = createEvent<DeleteChatParams>();
export const clearChatHistoryForAllRequested = createEvent<DeleteChatParams>();

export const deleteChatForMeFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	let result;
	try {
		result = await deleteChatForMe({ chatId });
	} catch (error) {
		handleChatMutationFailure(chatId, error);
		throw error;
	}

	if (result.successfully) {
		handleChatMutationSuccess(chatId);
	}

	return result;
});

export const deleteChatForAllFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	let result;
	try {
		result = await deleteChatForAll({ chatId });
	} catch (error) {
		handleChatMutationFailure(chatId, error);
		throw error;
	}

	if (result.successfully) {
		handleChatMutationSuccess(chatId);
	}

	return result;
});

export const clearChatHistoryFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	let result;
	try {
		result = await clearChatHistory({ chatId });
	} catch (error) {
		handleChatMutationFailure(chatId, error);
		throw error;
	}

	if (result.successfully) {
		handleChatMutationSuccess(chatId);
	}

	return result;
});

export const clearChatHistoryForAllFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	let result;
	try {
		result = await clearChatHistoryForAll({ chatId });
	} catch (error) {
		handleChatMutationFailure(chatId, error);
		throw error;
	}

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

sample({
	clock: clearChatHistoryForAllRequested,
	target: clearChatHistoryForAllFx,
});
