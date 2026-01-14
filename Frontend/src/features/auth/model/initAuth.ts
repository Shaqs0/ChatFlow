import { profilesApi } from '@/features/auth/api/authApi';
import { setAuthData, clearAuthData } from '@/features/auth/model/auth';

export async function initAuth() {
	try {
		const profile = await profilesApi();
		setAuthData(profile);
	} catch {
		clearAuthData();
	}
}
