import type { AuthData } from '../model/types';
import { api } from '../../../shared/api/baseQuery';
import { setAuthData } from '../model/auth';

export async function refreshTokenApi(): Promise<AuthData> {
	const { data } = await api.post('/token/refresh');
	const auth = data.data;

	setAuthData(auth);

	return auth;
}
