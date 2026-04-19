import { api } from '@/shared/api/baseQuery';
import { $auth, clearAuthData, clearSession } from './auth';
import { disconnectWs } from '@/entities/lib/ws';
import { markLoggedOut } from './logoutSessionFlag';

/**
 * Выход: удаляет сессию на сервере (DELETE /sessions/{sessionId}),
 * затем очищает локальное состояние и закрывает WebSocket.
 * sessionId в API совпадает с deviceId текущей сессии из ответа авторизации.
 */
export async function logoutUser(): Promise<void> {
	markLoggedOut();

	const auth = $auth.getState();
	const sessionId = auth?.deviceId;

	if (sessionId) {
		try {
			await api.delete(`/sessions/${sessionId}`);
		} catch {
			// всё равно выходим локально
		}
	}

	clearAuthData();
	clearSession();
	disconnectWs();
}
