import { createFileRoute } from '@tanstack/react-router';
import { requireAdminAuth } from '@/modules/admin/model/adminAuthGuard';
import { AdminUsersPage } from '@/modules/admin/pages/adminUsersPage';

export const Route = createFileRoute('/admin/users')({
	beforeLoad: () => {
		requireAdminAuth();
	},
	component: () => <AdminUsersPage />,
});
