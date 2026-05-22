import { Outlet, createFileRoute } from '@tanstack/react-router';
import { AdminRouteSeoNoIndex } from '@/modules/admin/ui/adminRouteSeo';

export const Route = createFileRoute('/admin')({
	component: () => (
		<>
			<AdminRouteSeoNoIndex />
			<Outlet />
		</>
	),
});
