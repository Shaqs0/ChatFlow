import { api } from '@/shared/api/baseQuery';
import type { AuthorizationRequest, AuthorizationResponse } from '@/features/auth/types/auth.types';
import type { Profile } from '@/features/auth/types/profile.types';

export async function authorizationApi(
	payload: AuthorizationRequest
): Promise<AuthorizationResponse> {
	const { data } = await api.post('/auth/authorization', payload, {

	});

	return {
		personId: data.data.personId,
		deviceId: data.data.deviceId,
		accessExpiresAt: data.data['access-expires-at'],
	};
}

export async function profilesApi(): Promise<Profile> {
	const { data } = await api.get('/profiles');
	return data.data; 
}