import type { AuthData } from '../model/types';
import { api } from '../../../shared/api/baseQuery';

export async function refreshTokenApi(): Promise<AuthData> {
	const { data } = await api.post(
		'/token/refresh',
		{},
		{
			headers: { 'Content-Type': 'application/json' },
		}
	);

	return data.data;
}
