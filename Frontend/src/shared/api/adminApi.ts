import axios from 'axios';
import { adminApiUrl } from '@/shared/config/env';
import { clearAdminAccessToken, getAdminAccessTokenSnapshot } from '@/modules/admin/model/adminSession';

export const adminApi = axios.create({
	headers: { 'Content-Type': 'application/json' },
});

adminApi.interceptors.request.use((config) => {
	config.baseURL = adminApiUrl;
	const token = getAdminAccessTokenSnapshot();
	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});

adminApi.interceptors.response.use(
	(r) => r,
	(err) => {
		if (axios.isAxiosError(err) && err.response?.status === 401) {
			clearAdminAccessToken();
			if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin/login')) {
				window.location.assign('/admin/login');
			}
		}
		return Promise.reject(err);
	},
);
