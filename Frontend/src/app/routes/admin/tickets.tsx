import { createFileRoute } from '@tanstack/react-router';
import { requireAdminAuth } from '@/modules/admin/model/adminAuthGuard';
import { AdminTicketsPage } from '@/modules/admin/pages/adminTicketsPage';

export const Route = createFileRoute('/admin/tickets')({
	beforeLoad: () => {
		requireAdminAuth();
	},
	component: () => <AdminTicketsPage />,
});
