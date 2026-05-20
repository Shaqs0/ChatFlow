import { adminApi } from '@/shared/api/adminApi';
import type { AdminPaged, AdminUserDetail, AdminUserListItem } from '@/modules/admin/model/types';

export async function adminListUsers(params: {
	limit?: number;
	offset?: number;
	query?: string;
}): Promise<AdminPaged<AdminUserListItem>> {
	const { data } = await adminApi.get<AdminPaged<AdminUserListItem>>('/admin/v1/users', {
		params: {
			limit: params.limit ?? 50,
			offset: params.offset ?? 0,
			...(params.query?.trim() ? { query: params.query.trim() } : {}),
		},
	});
	return data;
}

export async function adminGetUser(personId: string): Promise<AdminUserDetail> {
	const { data } = await adminApi.get<AdminUserDetail>(
		`/admin/v1/users/${encodeURIComponent(personId)}`,
	);
	return data;
}

export async function adminBanUser(personId: string): Promise<void> {
	await adminApi.post(`/admin/v1/users/${encodeURIComponent(personId)}/ban`);
}

export async function adminUnbanUser(personId: string): Promise<void> {
	await adminApi.post(`/admin/v1/users/${encodeURIComponent(personId)}/unban`);
}

export async function adminResetUserPassword(
	personId: string,
	newPassword?: string,
): Promise<string> {
	const { data } = await adminApi.post<{ temporaryPassword: string }>(
		`/admin/v1/users/${encodeURIComponent(personId)}/reset-password`,
		{ newPassword: newPassword ?? null },
	);
	return data.temporaryPassword;
}
