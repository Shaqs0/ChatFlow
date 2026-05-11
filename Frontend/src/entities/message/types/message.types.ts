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

export interface MessageAttachment {
	attachmentId: string;
	originalFileName: string;
	contentType: string;
	mediaKind?: string;
	sizeBytes?: number;
	encryptedSizeBytes?: number;
	encryption?: string;
	chunkSizeBytes?: number;
	noncePrefix?: string;
	createdAt?: string;
	width?: number;
	height?: number;
	durationMs?: number;
}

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
	attachments?: MessageAttachment[];
	pending?: boolean;
	error?: boolean;
	/** Текст ошибки при неудачной отправке/редактировании (показывается вместо красной рамки). */
	errorMessage?: string;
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
	/** Подпись для секретных чатов (E2E). Бэк требует её для SecretPrivate / SecretGroup. */
	signature?: string;
	/** Map deviceId → base64(RSA-OAEP-wrap(rawAesKey)). */
	keys?: Record<string, string>;
}
