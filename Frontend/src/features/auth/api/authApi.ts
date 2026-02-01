import axios from 'axios';
import type { AuthData } from '../model/types';
import { BASE_URL } from '../../../shared/config/env';

export async function refreshTokenApi(refreshToken: string): Promise<AuthData> {
	const { data } = await axios.post(
		`${BASE_URL}/token/refresh`,
		{},
		{
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${refreshToken}`, 
			},
		}
	);

	return data.data;
}
