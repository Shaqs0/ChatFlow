import { api } from '@/shared/api/baseQuery';

export async function patchAccountPhone(phoneNumber: string): Promise<void> {
	await api.patch('/account/phone', { phoneNumber });
}

export async function patchAccountPassword(oldPassword: string, newPassword: string): Promise<void> {
	await api.patch('/account/password', { oldPassword, newPassword });
}

/** Сервер снимает access/refresh cookie для текущей сессии. */
export async function postAccountExit(): Promise<void> {
	await api.post('/account/exit');
}

export async function deleteAccount(password: string): Promise<void> {
	await api.delete('/account', { data: { password } });
}
