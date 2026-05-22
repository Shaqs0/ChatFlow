import { describe, expect, it } from 'vitest';
import { shouldPersistChatSidebarQuery } from './persistedQuery';

describe('shouldPersistChatSidebarQuery', () => {
	it('разрешает список чатов', () => {
		expect(shouldPersistChatSidebarQuery({ queryKey: ['chats', 'list'] })).toBe(true);
	});

	it('разрешает последнее сообщение чата', () => {
		expect(shouldPersistChatSidebarQuery({ queryKey: ['chats', 'lastMessage', 'chat-1'] })).toBe(true);
	});

	it('не персистит расшифрованное превью секретного чата (e2e)', () => {
		expect(
			shouldPersistChatSidebarQuery({
				queryKey: ['chats', 'lastMessage', 'chat-secret', 'e2e', 'device-1'],
			}),
		).toBe(false);
	});

	it('запрещает прочие ключи', () => {
		expect(shouldPersistChatSidebarQuery({ queryKey: ['chats', 'info', 'id', true] })).toBe(false);
		expect(shouldPersistChatSidebarQuery({ queryKey: ['other'] })).toBe(false);
		expect(shouldPersistChatSidebarQuery({ queryKey: [] })).toBe(false);
	});
});
