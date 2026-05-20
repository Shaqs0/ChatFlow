import { adminApi } from '@/shared/api/adminApi';
import { setAdminAccessToken } from '@/modules/admin/model/adminSession';
import type { AdminProfile } from '@/modules/admin/model/types';

export type AdminLoginBody = { email: string; password: string };

export type AdminLoginResponse = {
	access_token: string;
	token_type: string;
};

export async function adminLogin(body: AdminLoginBody): Promise<void> {
	const { data } = await adminApi.post<AdminLoginResponse>('/admin/v1/auth/login', body);
	setAdminAccessToken(data.access_token);
}

export async function adminFetchMe(): Promise<AdminProfile> {
	const { data } = await adminApi.get<AdminProfile>('/admin/v1/auth/me');
	return data;
}
