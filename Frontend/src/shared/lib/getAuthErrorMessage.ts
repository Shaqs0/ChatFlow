import { isAxiosError } from 'axios';
import type { TFunction } from 'i18next';

type ApiPayload = {
	message?: string;
	type?: number;
};

function readPayload(data: unknown): ApiPayload {
	if (!data || typeof data !== 'object') return {};
	const o = data as Record<string, unknown>;
	const message =
		typeof o.message === 'string'
			? o.message
			: typeof o.Message === 'string'
				? o.Message
				: undefined;
	const type =
		typeof o.type === 'number'
			? o.type
			: typeof o.Type === 'number'
				? o.Type
				: undefined;
	return { message, type };
}

/** Значения вроде «Forbidden» в поле Errors — не показывать как основной текст. */
const TECHNICAL_PHRASES = new Set([
	'Forbidden',
	'Not Found',
	'Bad Request',
	'Too Many Requests',
	'Not Acceptable',
	'Unauthorized',
]);

function isAxiosDefaultMessage(msg: string): boolean {
	return /^Request failed with status code \d+$/i.test(msg.trim());
}

/**
 * Текст ошибки для экранов входа/регистрации без HTTP-кодов и сырого Axios.
 * Числовой `type` совпадает с `ChatFlow.Enums.ResponseType` (C#).
 */
export function getAuthErrorMessage(error: unknown, t: TFunction, lang: string): string {
	if (isAxiosError(error)) {
		const status = error.response?.status;
		const payload = readPayload(error.response?.data);
		const serverMsg = payload.message?.trim() ?? '';

		if (payload.type === 4 && lang.toLowerCase().startsWith('ru') && serverMsg) {
			return serverMsg;
		}
		if (payload.type === 4 || status === 429) {
			return t('apiErrors.responseType.4');
		}

		if (payload.type !== undefined) {
			const key = `apiErrors.responseType.${payload.type}`;
			const translated = t(key, { defaultValue: '' });
			if (translated && translated !== key) return translated;
		}

		if (status === 423) {
			if (lang.toLowerCase().startsWith('ru') && serverMsg) return serverMsg;
			return t('apiErrors.responseType.6');
		}

		if (serverMsg && lang.toLowerCase().startsWith('ru') && !TECHNICAL_PHRASES.has(serverMsg)) {
			return serverMsg;
		}

		if (status === 404) return t('apiErrors.responseType.5');
		if (status === 406) return t('apiErrors.responseType.1');
		if (status === 400) {
			if (serverMsg && !TECHNICAL_PHRASES.has(serverMsg)) return serverMsg;
			return t('apiErrors.badRequest');
		}
		if (status === 403) return t('apiErrors.forbiddenGeneric');
		if (status != null && status >= 500) return t('apiErrors.serverError');

		if (error.response == null) return t('apiErrors.network');

		return t('apiErrors.fallback');
	}

	if (error instanceof Error) {
		if (error.message === 'NoRecipientKeys') {
			return t('chat.secret.noRecipientKeys');
		}
		if (isAxiosDefaultMessage(error.message)) return t('apiErrors.fallback');
		return error.message;
	}

	return t('apiErrors.fallback');
}
