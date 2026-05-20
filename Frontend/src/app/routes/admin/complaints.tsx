import { createFileRoute } from '@tanstack/react-router';
import { requireAdminAuth } from '@/modules/admin/model/adminAuthGuard';
import { AdminComplaintsPage } from '@/modules/admin/pages/adminComplaintsPage';

export const Route = createFileRoute('/admin/complaints')({
	beforeLoad: () => {
		requireAdminAuth();
	},
	component: () => <AdminComplaintsPage />,
});
