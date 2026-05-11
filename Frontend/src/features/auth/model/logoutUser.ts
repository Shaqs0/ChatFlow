import { api } from '@/shared/api/baseQuery';
import { postAccountExit } from '@/features/account/api/accountApi';
import { $auth, clearAuthData, clearSession } from './auth';
import { clearLastLogin } from './lastLogin';
import { disconnectWs } from '@/entities/lib/ws';
import { lockPrivateKey } from '@/entities/crypto/keyVault';
import { markLoggedOut } from './logoutSessionFlag';


export async function logoutUser(): Promise<void> {
	markLoggedOut();

	const auth = $auth.getState();
	const sessionId = auth?.deviceId;

	try {
		await postAccountExit();
	} catch {
		// fallback: снимаем текущую сессию по id
		if (sessionId) {
			try {
				await api.delete(`/sessions/${sessionId}`);
			} catch {
				// игнорируем
			}
		}
	}

	clearAuthData();
	clearSession();
	clearLastLogin();
	lockPrivateKey();
	disconnectWs();
}
