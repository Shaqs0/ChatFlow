import { describe, expect, it } from 'vitest';
import { looksLikeEncryptedPayload } from './messageCrypto';

describe('looksLikeEncryptedPayload', () => {
	it('true при непустом keys', () => {
		expect(
			looksLikeEncryptedPayload({
				text: 'cipher',
				keys: { dev1: 'wrap1' },
				signature: '',
			}),
		).toBe(true);
	});

	it('false при пустом keys', () => {
		expect(looksLikeEncryptedPayload({ text: 'x', keys: {}, signature: '' })).toBe(false);
		expect(looksLikeEncryptedPayload({ text: 'x', signature: '' })).toBe(false);
	});
});
