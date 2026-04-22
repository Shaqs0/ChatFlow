export type PrivateChatListItem = { chatId: string; targetPersonId: string };
export type GroupChatListItem = { chatId: string; title: string; imageUrl?: string };
export type ChatListItem = PrivateChatListItem | GroupChatListItem;

export function isGroupChatListItem(chat: ChatListItem): chat is GroupChatListItem {
	return 'title' in chat;
}
