// message.types.ts
export interface Message {
	messageId: string;
	replyMessageId?: string | null;
	forwardedFrom?: {
		originalChatId: string;
		originalMessageId: string;
		originalSenderId: string;
	} | null;
	chatId: string;
	text: string;
	senderId: string;
	messageType: 'Send' | 'Receive';
	created: string;
	updated: string;
	signature?: string;
	keys?: Record<string, string>;
	pending?: boolean; // локальное поле для UI
	error?: boolean; // локальное поле для UI
	serverId?: string; // если временное сообщение заменяется реальным
}

export interface Pagination {
	totalCount: number;
	returnedCount: number;
	limit: number;
	offset: number;
	nextOffset: number;
}

export interface MessagesResponse {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: {
		pagination: Pagination;
		messages: Message[];
	};
}

export interface FetchMessagesResponse {
	messages: Message[];
	pagination: Pagination;
}

export interface SendMessageRequest {
	text: string;
}
