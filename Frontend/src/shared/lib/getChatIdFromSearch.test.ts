import { describe, expect, it } from 'vitest';
import { getChatIdFromSearch } from './getChatIdFromSearch';

describe('getChatIdFromSearch', () => {
	it('возвращает chatId из объекта поиска', () => {
		expect(getChatIdFromSearch({ chatId: 'abc-123' })).toBe('abc-123');
	});

	it('возвращает undefined при отсутствии chatId', () => {
		expect(getChatIdFromSearch({})).toBeUndefined();
		expect(getChatIdFromSearch(null)).toBeUndefined();
		expect(getChatIdFromSearch(undefined)).toBeUndefined();
	});
});
