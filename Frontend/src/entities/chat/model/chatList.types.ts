export type PrivateChatListItem = {
	chatId: string;
	targetPersonId: string;
	/** true для SecretPrivate-чатов, помеченных бэкендом как `secretChats`. */
	secret?: boolean;
};
export type GroupChatListItem = {
	chatId: string;
	title: string;
	imageUrl?: string;
	/** true для SecretGroup-чатов. */
	secret?: boolean;
};
export type ChatListItem = PrivateChatListItem | GroupChatListItem;

export function isGroupChatListItem(chat: ChatListItem): chat is GroupChatListItem {
	return 'title' in chat;
}
