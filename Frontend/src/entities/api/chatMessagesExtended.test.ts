import { describe, expect, it } from 'vitest';
import { unwrapMessage } from './chatMessagesExtended';

const minimalMsg = {
	messageId: 'mid-1',
	chatId: 'chat-1',
	text: 'hello',
	senderId: 'person-1',
};

describe('unwrapMessage', () => {
	it('достаёт сообщение из data.message (ответ reply/send)', () => {
		const m = unwrapMessage({
			data: { message: { ...minimalMsg } },
		});
		expect(m.messageId).toBe('mid-1');
		expect(m.text).toBe('hello');
	});

	it('достаёт сообщение из data напрямую (ответ GET сообщения по id)', () => {
		const m = unwrapMessage({
			data: { ...minimalMsg },
		});
		expect(m.messageId).toBe('mid-1');
		expect(m.text).toBe('hello');
	});

	it('принимает вложенное сообщение в data.Message (PascalCase)', () => {
		const m = unwrapMessage({
			data: { Message: { ...minimalMsg, messageId: 'mid-2' } },
		});
		expect(m.messageId).toBe('mid-2');
	});

	it('принимает сообщение в корне message', () => {
		const m = unwrapMessage({
			message: { ...minimalMsg, messageId: 'mid-3' },
		});
		expect(m.messageId).toBe('mid-3');
	});

	it('не путает data с полем message-строкой с телом сообщения', () => {
		const m = unwrapMessage({
			data: {
				messageId: 'mid-flat',
				chatId: 'c',
				text: 'x',
				senderId: 's',
			},
		});
		expect(m.messageId).toBe('mid-flat');
	});

	it('бросает при отсутствии сообщения', () => {
		expect(() => unwrapMessage({ data: {} })).toThrow('API response without message');
		expect(() => unwrapMessage({})).toThrow('API response without message');
	});
});
