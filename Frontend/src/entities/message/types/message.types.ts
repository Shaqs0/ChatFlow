export type ServiceMessagePayload = {
	kind: string;
	actorPersonId?: string;
	targetPersonId?: string;
	secondaryTargetPersonId?: string;
	entityId?: string;
	oldValue?: string;
	newValue?: string;
	metadata?: Record<string, string>;
};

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
	messageType: 'Send' | 'Receive' | 'Updated';
	serviceMessage?: ServiceMessagePayload | null;
	created?: string;
	updated?: string;
	signature?: string;
	keys?: Record<string, string>;
	pending?: boolean;
	error?: boolean;
	serverId?: string;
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
