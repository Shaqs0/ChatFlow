import { describe, expect, it } from 'vitest';
import { privacyAtHandle } from './privacyAtHandle';

describe('privacyAtHandle', () => {
	it('добавляет @ к тегу и убирает лишний @', () => {
		expect(privacyAtHandle('5146-8355', 'pid')).toBe('@5146-8355');
		expect(privacyAtHandle('@9999-0001', 'pid')).toBe('@9999-0001');
	});

	it('без тега использует personId', () => {
		expect(privacyAtHandle(undefined, 'abc-123')).toBe('@abc-123');
		expect(privacyAtHandle('', 'uuid')).toBe('@uuid');
	});
});
