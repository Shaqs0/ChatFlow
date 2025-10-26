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

// Удаляет чат только для себя
export async function deleteChatForMe({ chatId }: DeleteChatParams): Promise<DeleteChatResponse> {
  const response = await api.delete(`/chats/${chatId}`);
  return response.data;
}

// Удаляет чат для обоих собеседников
export async function deleteChatForAll({ chatId }: DeleteChatParams): Promise<DeleteChatResponse> {
  const response = await api.delete(`/chats/${chatId}/all`);
  return response.data;
}
