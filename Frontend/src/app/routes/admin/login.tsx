import { createFileRoute, redirect } from '@tanstack/react-router';
import { getAdminAccessTokenSnapshot } from '@/modules/admin/model/adminSession';
import { AdminLoginPage } from '@/modules/admin/pages/adminLoginPage';
import { ROUTES } from '@/shared/config/routes';

export const Route = createFileRoute('/admin/login')({
	beforeLoad: () => {
		if (getAdminAccessTokenSnapshot()) {
			throw redirect({ to: ROUTES.adminComplaints });
		}
	},
	component: () => <AdminLoginPage />,
});
