import { AUTH_PASSWORD_MAX_LENGTH, AUTH_PASSWORD_MIN_LENGTH } from '../config/constants';

export function passwordHasLetter(value: string): boolean {
	return [...value].some((ch) => /\p{L}/u.test(ch));
}

export function passwordHasDigit(value: string): boolean {
	return [...value].some((ch) => /\p{N}/u.test(ch));
}

export function passwordHasSpecial(value: string): boolean {
	return [...value].some((ch) => !/\p{L}|\p{N}|\s/u.test(ch));
}

export function meetsPasswordComplexity(value: string): boolean {
	if (value.length < AUTH_PASSWORD_MIN_LENGTH || value.length > AUTH_PASSWORD_MAX_LENGTH) return false;
	return passwordHasLetter(value) && passwordHasDigit(value) && passwordHasSpecial(value);
}
