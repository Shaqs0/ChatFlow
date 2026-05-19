import { createFileRoute } from '@tanstack/react-router';
import { AdminComplaintsPage } from '@/pages/admin/adminComplaintsPage';

export const Route = createFileRoute('/admin/complaints')({
	component: () => <AdminComplaintsPage />,
});
