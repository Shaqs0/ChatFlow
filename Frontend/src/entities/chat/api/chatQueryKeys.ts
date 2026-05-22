export const chatQueryKeys = {
	all: ['chats'] as const,
	list: () => [...chatQueryKeys.all, 'list'] as const,
	lastMessage: (chatId: string) => [...chatQueryKeys.all, 'lastMessage', chatId] as const,
	lastMessageDecrypted: (chatId: string, deviceId: string) =>
		[...chatQueryKeys.all, 'lastMessage', chatId, 'e2e', deviceId] as const,
	info: (chatId: string, isGroup: boolean) => [...chatQueryKeys.all, 'info', chatId, isGroup] as const,
	pinned: (chatId: string) => [...chatQueryKeys.all, chatId, 'pinned'] as const,
} as const;
