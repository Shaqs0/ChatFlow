import axios, { AxiosError, AxiosHeaders } from 'axios';
import { redirect, isRedirect } from '@tanstack/react-router';
import type { AxiosRequestConfig } from 'axios';
import { BASE_URL } from '../config/env';

interface CustomAxiosRequestConfig extends AxiosRequestConfig {
	_retry?: boolean;
}

type AuthHandlers = {
	refreshAuth: () => Promise<unknown>;
	clearAuth: () => void;
};

let authHandlers: AuthHandlers | null = null;

export function configureApiAuthHandlers(handlers: AuthHandlers) {
	authHandlers = handlers;
}

export const api = axios.create({
	baseURL: BASE_URL,
	headers: { 'Content-Type': 'application/json' },
	withCredentials: true,
});

api.interceptors.request.use((config) => {
	/**
	 * У инстанса задан Content-Type: application/json.
	 * В transformRequest axios при этом превращает FormData в JSON — ломается POST multipart (медиа в чат).
	 * Сбрасываем тип, чтобы браузер выставил multipart с boundary.
	 */
	if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
		const headers = AxiosHeaders.from(config.headers);
		headers.setContentType(undefined);
		config.headers = headers;
	}
	return config;
});


function shouldSkip401RefreshRetry(config: CustomAxiosRequestConfig | undefined): boolean {
	const url = config?.url ?? '';
	/* Без повтора: обновление токена, вход и регистрация (иначе зацикливание или лишний refresh). */
	return (
		url.includes('/token/refresh') ||
		url.includes('token/refresh') ||
		url.includes('/auth/authorization') ||
		url.includes('auth/authorization') ||
		url.includes('/auth/registration') ||
		url.includes('auth/registration') ||
		url.includes('/account/exit') ||
		url.includes('account/exit')
	);
}

api.interceptors.response.use(
	res => res,
	async (error: AxiosError) => {
		const originalRequest = error.config as CustomAxiosRequestConfig;
		const handlers = authHandlers;

		if (
			error.response?.status === 401 &&
			originalRequest &&
			!originalRequest._retry &&
			handlers &&
			!shouldSkip401RefreshRetry(originalRequest)
		) {
			originalRequest._retry = true;

			try {
				await handlers.refreshAuth();
				return api(originalRequest);
			} catch (e) {
				if (isRedirect(e)) throw e;
				handlers.clearAuth();
				throw redirect({ to: '/login' });
			}
		}

		return Promise.reject(error);
	}
);
