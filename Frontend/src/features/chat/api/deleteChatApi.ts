import { api } from '../../../shared/api/baseQuery';

export interface DeleteChatResponse {
  message: string;
  successfully: boolean;
  status: number;
  type: string;
  errors?: string;
  data: string;
}

export interface DeleteChatParams {
  chatId: string;
}

export async function deleteChatForMe({ chatId }: DeleteChatParams): Promise<DeleteChatResponse> {
	const response = await api.delete(`/chats/${chatId}`);
	return response.data;
}

export async function deleteChatForAll({ chatId }: DeleteChatParams): Promise<DeleteChatResponse> {
	const response = await api.delete(`/chats/${chatId}/all`);
	return response.data;
}

export async function clearChatHistory({ chatId }: DeleteChatParams): Promise<DeleteChatResponse> {
	const response = await api.delete(`/chats/${chatId}/messages`);
	return response.data;
}

export async function clearChatHistoryForAll({ chatId }: DeleteChatParams): Promise<DeleteChatResponse> {
	const response = await api.delete(`/chats/${chatId}/messages/all`);
	return response.data;
}
