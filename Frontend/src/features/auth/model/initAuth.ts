import { profilesApi } from '../api/authApi';
import { setAuthData, clearAuthData } from './auth';

export async function initAuth() {
	try {
		const profile = await profilesApi();
		setAuthData(profile);
	} catch {
		clearAuthData();
	}
}
