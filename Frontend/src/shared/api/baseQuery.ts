import axios, { AxiosError } from 'axios';
import { redirect, isRedirect } from '@tanstack/react-router';
import type { AxiosRequestConfig } from 'axios';
import { BASE_URL } from '../config/env';

interface CustomAxiosRequestConfig extends AxiosRequestConfig {
	_retry?: boolean;
}

type AuthHandlers = {
	getAuth: () => unknown;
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

api.interceptors.request.use(config => {
	return config;
});


api.interceptors.response.use(
	res => res,
	async (error: AxiosError) => {
		const originalRequest = error.config as CustomAxiosRequestConfig;
		const handlers = authHandlers;

		if (error.response?.status === 401 && !originalRequest._retry && handlers) {
			originalRequest._retry = true;

			const auth = handlers.getAuth();
			if (!auth) {
				throw redirect({ to: '/login' });
			}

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
