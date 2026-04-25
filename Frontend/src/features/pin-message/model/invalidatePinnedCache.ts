import { queryClient } from '@/app/providers/QueryClient';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import {
	pinMessageForMeFx,
	unpinMessageForMeFx,
	pinMessageForAllFx,
	unpinMessageForAllFx,
} from './pinMessageFx';
import { messageDeleted } from '@/features/delete-message/model/deleteMessageFx';

function invalidate(chatId: string) {
	void queryClient.invalidateQueries({ queryKey: chatQueryKeys.pinned(chatId) });
}

[pinMessageForMeFx, unpinMessageForMeFx, pinMessageForAllFx, unpinMessageForAllFx].forEach((fx) => {
	fx.done.watch(({ params }) => invalidate(params.chatId));
});

messageDeleted.watch(({ chatId }) => invalidate(chatId));
