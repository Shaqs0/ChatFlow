import { describe, expect, it } from 'vitest';
import {
	meetsPasswordComplexity,
	passwordHasDigit,
	passwordHasLetter,
	passwordHasSpecial,
} from './passwordPolicy';

describe('passwordPolicy', () => {
	it('meetsPasswordComplexity совпадает с примерами из PasswordValidatorTests (backend)', () => {
		expect(meetsPasswordComplexity('Password1!ab')).toBe(true);
		expect(meetsPasswordComplexity('Aa1!aaaaaa')).toBe(true);
		expect(meetsPasswordComplexity('MyP@ssw0rd')).toBe(true);
	});

	it('отклоняет слабые пароли как на бэкенде', () => {
		expect(meetsPasswordComplexity('123123123123')).toBe(false);
		expect(meetsPasswordComplexity('passwordonly')).toBe(false);
		expect(meetsPasswordComplexity('PASSWORDONLY1')).toBe(false);
		expect(meetsPasswordComplexity('NoDigits!!')).toBe(false);
		expect(meetsPasswordComplexity('NoSymbol123')).toBe(false);
		expect(meetsPasswordComplexity('Short1!')).toBe(false);
		expect(meetsPasswordComplexity('')).toBe(false);
	});

	it('passwordHasLetter / passwordHasDigit / passwordHasSpecial', () => {
		expect(passwordHasLetter('a')).toBe(true);
		expect(passwordHasDigit('1')).toBe(true);
		expect(passwordHasSpecial('!')).toBe(true);
		expect(passwordHasSpecial(' ')).toBe(false);
	});
});
