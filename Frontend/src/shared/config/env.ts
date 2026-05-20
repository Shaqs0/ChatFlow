const env = {
	apiUrl: import.meta.env.VITE_API_URL,
	adminApiUrl: import.meta.env.VITE_ADMIN_API_URL as string | undefined,
};

export const BASE_URL = (env.apiUrl ?? '').trim();;

export const adminApiUrl = (env.adminApiUrl ?? '').trim();