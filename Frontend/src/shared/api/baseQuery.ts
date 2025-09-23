import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL;

export const api = axios.create({
	baseURL: BASE_URL,
	headers: { 'Content-Type': 'application/json' },
	withCredentials: true,
});

api.interceptors.response.use(
	res => res,
	async (error) => {
		if (error.response?.status === 401 || error.response?.status === 403) {
			throw error;
		}

		return Promise.reject(error);
	}
);
