import { describe, expect, it } from 'vitest';
import { sortChatsByLastMessageCreated } from './sortChatsByLastMessageCreated';

describe('sortChatsByLastMessageCreated', () => {
	it('сортирует чаты по убыванию времени последнего сообщения', () => {
		const chats = [{ chatId: 'a' }, { chatId: 'b' }, { chatId: 'c' }];
		const created = [
			'2024-01-01T10:00:00.000Z',
			'2024-01-03T10:00:00.000Z',
			'2024-01-02T10:00:00.000Z',
		];
		const sorted = sortChatsByLastMessageCreated(chats, created);
		expect(sorted.map((c) => c.chatId)).toEqual(['b', 'c', 'a']);
	});

	it('ставит чаты без даты в конец', () => {
		const chats = [{ chatId: 'x' }, { chatId: 'y' }];
		const sorted = sortChatsByLastMessageCreated(chats, [undefined, '2024-06-01T00:00:00.000Z']);
		expect(sorted.map((c) => c.chatId)).toEqual(['y', 'x']);
	});
});
