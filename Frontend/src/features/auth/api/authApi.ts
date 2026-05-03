import type { AuthData } from '../model/types';
import { api } from '../../../shared/api/baseQuery';
import { setAuthData } from '../model/auth';

let refreshInFlight: Promise<AuthData> | null = null;

export async function refreshTokenApi(): Promise<AuthData> {
	if (!refreshInFlight) {
		refreshInFlight = (async () => {
			const { data } = await api.post('/token/refresh');
			const auth = data.data;
			setAuthData(auth);
			return auth;
		})().finally(() => {
			refreshInFlight = null;
		});
	}
	return refreshInFlight;
}
