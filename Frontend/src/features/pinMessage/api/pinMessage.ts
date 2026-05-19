import { api } from '../../../shared/api/baseQuery';

export interface PinMessageParams {
	chatId: string;
	messageId: string;
}

export async function pinMessageForMe({ chatId, messageId }: PinMessageParams) {
	const { data } = await api.post(`/chats/${chatId}/pinned/${messageId}`);
	return data;
}

export async function unpinMessageForMe({ chatId, messageId }: PinMessageParams) {
	const { data } = await api.delete(`/chats/${chatId}/pinned/${messageId}`);
	return data;
}

export async function pinMessageForAll({ chatId, messageId }: PinMessageParams) {
	const { data } = await api.post(`/chats/${chatId}/pinned/${messageId}/all`);
	return data;
}

export async function unpinMessageForAll({ chatId, messageId }: PinMessageParams) {
	const { data } = await api.delete(`/chats/${chatId}/pinned/${messageId}/all`);
	return data;
}
