export function sortChatsByLastMessageCreated<T extends { chatId: string }>(
	chats: T[],
	lastMessageCreated: (string | undefined)[],
): T[] {
	const enriched = chats.map((chat, i) => {
		const created = lastMessageCreated[i];
		const ts = created ? Date.parse(created) : 0;
		return { chat, ts };
	});
	return [...enriched].sort((a, b) => b.ts - a.ts).map((x) => x.chat);
}
