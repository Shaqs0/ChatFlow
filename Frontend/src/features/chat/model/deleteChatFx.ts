import { createEffect, createEvent, sample } from 'effector';
import { deleteChatForMe, deleteChatForAll, clearChatHistory } from '../api/deleteChatApi';
import { chatsRefreshed } from '../../../entities/chat/model/store';
import { router } from '../../../app/providers/router.instance';

export interface DeleteChatParams {
  chatId: string;
}

export const deleteChatForMeRequested = createEvent<DeleteChatParams>();
export const deleteChatForAllRequested = createEvent<DeleteChatParams>();
export const clearChatHistoryRequested = createEvent<DeleteChatParams>();

export const deleteChatForMeFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	const result = await deleteChatForMe({ chatId });
  
	if (result.successfully) {
		chatsRefreshed();
    
		const currentChatId = (router.state.location.search as any)?.chatId;
		if (currentChatId === chatId) {
			router.navigate({ to: '/' });
		}
	}
  
	return result;
});

export const deleteChatForAllFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	const result = await deleteChatForAll({ chatId });
  
	if (result.successfully) {
		chatsRefreshed();
    
		const currentChatId = (router.state.location.search as any)?.chatId;
		if (currentChatId === chatId) {
			router.navigate({ to: '/' });
		}
	}
  
	return result;
});

export const clearChatHistoryFx = createEffect(async ({ chatId }: DeleteChatParams) => {
	const result = await clearChatHistory({ chatId });
  
	if (result.successfully) {
		chatsRefreshed();
    
		const currentChatId = (router.state.location.search as any)?.chatId;
		if (currentChatId === chatId) {
			router.navigate({ to: '/' });
		}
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
