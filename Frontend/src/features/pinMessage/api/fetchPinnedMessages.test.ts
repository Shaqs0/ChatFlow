import { describe, expect, it } from 'vitest';
import { normalizePinnedPayload } from './fetchPinnedMessages';

describe('normalizePinnedPayload', () => {
	it('возвращает пустой список при пустом ответе', () => {
		const r = normalizePinnedPayload({});
		expect(r.messages).toEqual([]);
		expect(r.countPinnedMessage).toBe(0);
	});

	it('нормализует camelCase список и countPinnedMessage', () => {
		const r = normalizePinnedPayload({
			countPinnedMessage: 2,
			messages: [
				{ messageId: 'a', text: 'one' },
				{ messageId: 'b', text: 'two' },
			],
		});
		expect(r.countPinnedMessage).toBe(2);
		expect(r.messages).toHaveLength(2);
		expect(r.messages[0]).toEqual({ messageId: 'a', text: 'one' });
	});

	it('нормализует PascalCase и обёртку data', () => {
		const r = normalizePinnedPayload({
			Data: {
				CountPinnedMessage: 1,
				Messages: [{ MessageId: 'x1', Text: 'pinned' }],
			},
		});
		expect(r.countPinnedMessage).toBe(1);
		expect(r.messages[0]).toEqual({ messageId: 'x1', text: 'pinned' });
	});

	it('подставляет count из длины списка, если count не число', () => {
		const r = normalizePinnedPayload({
			messages: [{ messageId: 'only', text: 't' }],
		});
		expect(r.countPinnedMessage).toBe(1);
	});

	it('пропускает элементы без messageId', () => {
		const r = normalizePinnedPayload({
			messages: [{ text: 'no id' }, { messageId: 'ok', text: 'yes' }],
		});
		expect(r.messages).toEqual([{ messageId: 'ok', text: 'yes' }]);
	});
});
