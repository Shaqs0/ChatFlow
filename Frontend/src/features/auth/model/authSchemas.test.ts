import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from './authSchemas';


const validPhonesInternational = [
	'+12025550172', // US
	'+447911123456', // GB
	'+79991234567', // RU
] as const;

const validPasswordLogin = '1234567890';

describe('loginSchema', () => {
	it.each(validPhonesInternational)('принимает валидный телефон (%s) и пароль', (login) => {
		const r = loginSchema.safeParse({
			login,
			password: validPasswordLogin,
		});
		expect(r.success).toBe(true);
	});

	it('отклоняет пустой логин', () => {
		const r = loginSchema.safeParse({ login: '', password: validPasswordLogin });
		expect(r.success).toBe(false);
	});

	it('отклоняет невалидный телефон', () => {
		const r = loginSchema.safeParse({ login: 'not-a-phone', password: validPasswordLogin });
		expect(r.success).toBe(false);
	});

	it('отклоняет пароль короче 10 символов', () => {
		const r = loginSchema.safeParse({
			login: validPhonesInternational[0],
			password: '123456789',
		});
		expect(r.success).toBe(false);
	});

	it('отклоняет пароль длиннее 50 символов', () => {
		const r = loginSchema.safeParse({
			login: validPhonesInternational[0],
			password: 'a'.repeat(51),
		});
		expect(r.success).toBe(false);
	});
});

describe('registerSchema', () => {
	const base = {
		surname: 'Иванов',
		name: 'Иван',
		login: validPhonesInternational[1],
		password: 'Password123!',
		confirmPassword: 'Password123!',
	};

	it('принимает валидные данные', () => {
		const r = registerSchema.safeParse(base);
		expect(r.success).toBe(true);
	});

	it('отклоняет пароль без спецсимвола', () => {
		const r = registerSchema.safeParse({
			...base,
			password: 'Password1234',
			confirmPassword: 'Password1234',
		});
		expect(r.success).toBe(false);
	});

	it('отклоняет несовпадение паролей', () => {
		const r = registerSchema.safeParse({
			...base,
			confirmPassword: 'Password124!',
		});
		expect(r.success).toBe(false);
		if (!r.success) {
			const paths = r.error.issues.map((i) => i.path.join('.'));
			expect(paths).toContain('confirmPassword');
		}
	});

	it('отклоняет слишком короткий пароль регистрации', () => {
		const r = registerSchema.safeParse({
			...base,
			password: 'Short1!',
			confirmPassword: 'Short1!',
		});
		expect(r.success).toBe(false);
	});
});
