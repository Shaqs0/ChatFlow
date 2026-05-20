import { describe, expect, it } from 'vitest';
import type { Message } from '@/entities/message/types/message.types';
import { normalizeChatMessageSearchMatches } from './normalizeChatMessageSearchMatches';

const mk = (over: Partial<Message> & Pick<Message, 'messageId' | 'chatId' | 'text'>): Message => ({
	senderId: 'p1',
	messageType: 'Send',
	...over,
});

describe('normalizeChatMessageSearchMatches', () => {
	const chatId = 'chat-1';

	it('возвращает пустой массив без chatId или пустого запроса', () => {
		expect(normalizeChatMessageSearchMatches(undefined, [], 'hi')).toEqual([]);
		expect(normalizeChatMessageSearchMatches(chatId, [], '   ')).toEqual([]);
		expect(normalizeChatMessageSearchMatches(chatId, [], '')).toEqual([]);
	});

	it('фильтрует по подстроке без учёта регистра и сортирует по created', () => {
		const messages: Message[] = [
			mk({
				messageId: 'm2',
				chatId,
				text: 'Hello World',
				created: '2024-01-02T00:00:00.000Z',
			}),
			mk({
				messageId: 'm1',
				chatId,
				text: 'world lower',
				created: '2024-01-01T00:00:00.000Z',
			}),
			mk({
				messageId: 'm3',
				chatId: 'other',
				text: 'world',
				created: '2024-01-03T00:00:00.000Z',
			}),
			mk({
				messageId: 'm4',
				chatId,
				text: 'skip pending',
				pending: true,
				created: '2024-01-04T00:00:00.000Z',
			}),
			mk({
				messageId: 'm5',
				chatId,
				text: 'service',
				serviceMessage: { kind: 'x' },
				created: '2024-01-05T00:00:00.000Z',
			}),
		];
		const out = normalizeChatMessageSearchMatches(chatId, messages, 'WORLD');
		expect(out.map((m) => m.messageId)).toEqual(['m1', 'm2']);
	});

	it('не включает сообщения с пустым текстом', () => {
		const messages: Message[] = [
			mk({ messageId: 'a', chatId, text: '   ' }),
			mk({ messageId: 'b', chatId, text: 'ok' }),
		];
		expect(normalizeChatMessageSearchMatches(chatId, messages, 'ok')).toHaveLength(1);
		expect(normalizeChatMessageSearchMatches(chatId, messages, 'ok')[0]?.messageId).toBe('b');
	});
});
