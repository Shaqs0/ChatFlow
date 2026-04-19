import { z } from 'zod';
import { isValidPhoneNumber } from 'react-phone-number-input';
import {
	AUTH_NAME_MAX_LENGTH,
	AUTH_PASSWORD_MAX_LENGTH,
	AUTH_PHONE_MAX_LENGTH,
} from '../config/constants';

export const loginSchema = z.object({
	login: z
		.string()
		.min(1, 'auth.login.validation.loginRequired')
		.refine((value) => isValidPhoneNumber(value), 'auth.login.validation.phoneInvalid'),
	password: z
		.string()
		.min(1, 'auth.login.validation.passwordRequired')
		.max(AUTH_PASSWORD_MAX_LENGTH, 'auth.validation.maxLength')
		.min(6, 'auth.login.validation.passwordMinLength'),
});

export const registerSchema = z
	.object({
		surname: z
			.string()
			.min(1, 'auth.register.validation.surnameRequired')
			.max(AUTH_NAME_MAX_LENGTH, 'auth.validation.maxLength'),
		name: z
			.string()
			.min(1, 'auth.register.validation.nameRequired')
			.max(AUTH_NAME_MAX_LENGTH, 'auth.validation.maxLength'),
		login: z
			.string()
			.min(1, 'auth.register.validation.phoneRequired')
			.max(AUTH_PHONE_MAX_LENGTH, 'auth.validation.maxLength')
			.refine((value) => isValidPhoneNumber(value), 'auth.register.validation.phoneInvalid'),
		password: z
			.string()
			.min(1, 'auth.register.validation.passwordRequired')
			.max(AUTH_PASSWORD_MAX_LENGTH, 'auth.validation.maxLength')
			.min(10, 'auth.register.validation.passwordMinLength'),
		confirmPassword: z
			.string()
			.min(1, 'auth.register.validation.confirmPasswordRequired')
			.max(AUTH_PASSWORD_MAX_LENGTH, 'auth.validation.maxLength'),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: 'auth.register.validation.passwordMismatch',
		path: ['confirmPassword'],
	});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;

