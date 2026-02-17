import axios, { AxiosError } from 'axios';
import { redirect } from '@tanstack/react-router';
import type { AxiosRequestConfig } from 'axios';
import { refreshTokenApi } from '@/features/auth/api/authApi';
import { BASE_URL } from '../config/env';
import { $auth, clearAuthData } from '@/features/auth/model/auth';

interface CustomAxiosRequestConfig extends AxiosRequestConfig {
	_retry?: boolean;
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

		if (error.response?.status === 401 && !originalRequest._retry) {
			originalRequest._retry = true;

			const auth = $auth.getState();
			if (!auth) {
				throw redirect({ to: '/login' });
			}

			try {
				await refreshTokenApi();
				return api(originalRequest);
			} catch {
				clearAuthData();
				throw redirect({ to: '/login' });
			}
		}

		return Promise.reject(error);
	}
);
