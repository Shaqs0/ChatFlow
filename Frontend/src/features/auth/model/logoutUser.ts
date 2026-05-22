import { api } from '@/shared/api/baseQuery';
import { postAccountExit } from '@/features/account/api/accountApi';
import { $auth, clearAuthData, clearSession } from './auth';
import { clearLastLogin } from './lastLogin';
import { disconnectWs } from '@/entities/lib/ws';
import { lockPrivateKey } from '@/entities/crypto/keyVault';
import { markLoggedOut } from './logoutSessionFlag';
import { queryClient } from '@/shared/api/queryClient';
import { clearPersistedQueryClient } from '@/shared/lib/persistedQuery';


export async function logoutUser(): Promise<void> {
	markLoggedOut();

	const auth = $auth.getState();
	const sessionId = auth?.deviceId;

	try {
		await postAccountExit();
	} catch {
		if (sessionId) {
			try {
				await api.delete(`/sessions/${sessionId}`);
			} catch {
				// ignore
			}
		}
	}

	clearAuthData();
	clearSession();
	clearLastLogin();
	lockPrivateKey();
	disconnectWs();
	void clearPersistedQueryClient();
	queryClient.clear();
}
