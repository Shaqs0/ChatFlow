export const chatReadQueryKeys = {
	all: ['chatRead'] as const,
	unread: (chatId: string) => [...chatReadQueryKeys.all, 'unread', chatId] as const,
	readCount: (chatId: string, messageId: string) =>
		[...chatReadQueryKeys.all, 'readCount', chatId, messageId] as const,
	readList: (chatId: string, messageId: string) =>
		[...chatReadQueryKeys.all, 'readList', chatId, messageId] as const,
} as const;
