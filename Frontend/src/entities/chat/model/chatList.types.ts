export type PrivateChatListItem = {
	chatId: string;
	targetPersonId: string;
	secret?: boolean;
};
export type GroupChatListItem = {
	chatId: string;
	title: string;
	imageUrl?: string;
	secret?: boolean;
};
export type ChatListItem = PrivateChatListItem | GroupChatListItem;

export function isGroupChatListItem(chat: ChatListItem): chat is GroupChatListItem {
	return 'title' in chat;
}
