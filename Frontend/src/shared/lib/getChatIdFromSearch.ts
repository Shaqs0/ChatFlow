export function getChatIdFromSearch(search: unknown): string | undefined {
	return (search as { chatId?: string } | null | undefined)?.chatId;
}

