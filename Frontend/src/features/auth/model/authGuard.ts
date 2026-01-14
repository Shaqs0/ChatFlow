import { redirect } from '@tanstack/react-router';
import { $auth } from '@/features/auth/model/auth';

export const requireAuth = (redirectTo = '/login') => {
	return () => {
		const auth = $auth.getState();
		if (!auth) {
			throw redirect({ to: redirectTo });
		}
	};
};
