import { redirect } from '@tanstack/react-router';
import { ROUTES } from '@/shared/config/routes';
import { getAdminAccessTokenSnapshot } from './adminSession';

export function requireAdminAuth(): void {
	if (!getAdminAccessTokenSnapshot()) {
		throw redirect({ to: ROUTES.adminLogin });
	}
}
