import { createEffect } from 'effector';
import { pinMessage } from '@/features/pin-message/api/pinMessage';

export const pinMessageFx = createEffect(
	async ({ chatId, messageId }: { chatId: string; messageId: string }) => {
		const response = await pinMessage(chatId, messageId);
		return response.data;
	}
);
