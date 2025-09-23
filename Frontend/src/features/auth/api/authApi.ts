import { api } from '../../../shared/api/baseQuery';

export interface AuthorizationRequest {
  login: string;
  password: string;
  publicKey: string;
  refreshToken?: string;
}

export interface AuthorizationResponse {
  personId: string;
  deviceId: string;
  accessExpiresAt: string;
}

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

export interface Profile {
  name: string;
  surname: string;
  tag: string;
  description: string;
  images: { imageId: string; url: string }[];
}

export async function profilesApi(): Promise<Profile> {
	const { data } = await api.get('/profiles');
	return data.data; 
}
