import { describe, expect, it } from 'vitest';
import { privacyPairForPolicy } from './privacyApi';

describe('privacyPairForPolicy', () => {
	it('для AllowList отправляет только allow', () => {
		expect(privacyPairForPolicy('AllowList', ['a', 'a', ' b '], ['x'])).toEqual({ allow: ['a', 'b'], deny: [] });
	});

	it('для Everyone и DenyList отправляет только deny', () => {
		expect(privacyPairForPolicy('Everyone', ['a'], ['y', 'y'])).toEqual({ allow: [], deny: ['y'] });
		expect(privacyPairForPolicy('DenyList', ['a'], ['z'])).toEqual({ allow: [], deny: ['z'] });
	});

	it('для Nobody оба списка пустые', () => {
		expect(privacyPairForPolicy('Nobody', ['a'], ['b'])).toEqual({ allow: [], deny: [] });
	});
});
