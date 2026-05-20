import { describe, expect, it } from 'vitest';
import { buildSearchPanelResults } from './buildSearchPanelResults';

describe('buildSearchPanelResults', () => {
	it('убирает текущего пользователя из списка и обнуляет каналы', () => {
		const { results, hasResults } = buildSearchPanelResults(
			{
				user: [
					{ personId: 'self', name: 'Я', surname: '', tag: '' },
					{ personId: 'u2', name: 'Друг', surname: '', tag: '' },
				],
				group: [{ groupId: 'g1', title: 'Группа' }],
				channel: [{ channelId: 'c1', title: 'Канал' }],
			},
			'self',
		);
		expect(results.user).toHaveLength(1);
		expect(results.user[0]?.personId).toBe('u2');
		expect(results.channel).toEqual([]);
		expect(results.group).toHaveLength(1);
		expect(hasResults).toBe(true);
	});

	it('даёт пустой результат при отсутствии данных', () => {
		const { results, hasResults } = buildSearchPanelResults(undefined, 'self');
		expect(results.user).toEqual([]);
		expect(results.group).toEqual([]);
		expect(results.channel).toEqual([]);
		expect(hasResults).toBe(false);
	});
});
