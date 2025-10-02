import { api } from './baseQuery';
import type { Message } from '../../entities/message/types/message.types';

interface Pagination {
  totalCount: number;
  returnedCount: number;
  limit: number;
  offset: number;
  nextOffset: number;
}

export interface FetchMessagesResponse {
  messages: Message[];
  pagination: Pagination;
}

export async function getChats() {
	const res = await api.get('/chats');
	return res.data;
}

export async function getChatMessages(
	chatId: string,
	limit = 30,
	offset = 0
): Promise<FetchMessagesResponse> {
	const res = await api.get(`/chats/${chatId}/messages`, {
		params: { limit, offset },
	});

	const data = res.data?.data;

	return {
		messages: data?.messages ?? data?.items ?? [],
		pagination:
      data?.pagination ?? {
      	totalCount: (data?.messages ?? data?.items ?? []).length,
      	returnedCount: (data?.messages ?? data?.items ?? []).length,
      	limit,
      	offset,
      	nextOffset: offset,
      },
	};
}

export async function createChat(payload: { participantId: string }) {
	const res = await api.post('/chats/private', payload);
	return res.data;
}


export interface SendMessageResponse {
  message: string;
  successfully: boolean;
  status: number;
  type: string;
  errors?: string;
  data: {
    message: {
      messageId: string;
      replyMessageId?: string;
      forwardedFrom?: {
        originalChatId: string;
        originalMessageId: string;
        originalSenderId: string;
      };
      chatId: string;
      text: string;
      ownerId: string;
      messageType: 'Send';
      created: string;
      updated: string;
      signature?: string;
      keys?: Record<string, string>;
    };
  };
}


export type SendMessageRequest = {
  text: string;
  signature?: string;
  keys?: Record<string, string>;
};

export async function sendChatMessage(chatId: string, body: SendMessageRequest) {
	const res = await api.post(
		`/chats/${chatId}/messages/send`,
		body,
	
		
	);
	return res.data.data.message;
}