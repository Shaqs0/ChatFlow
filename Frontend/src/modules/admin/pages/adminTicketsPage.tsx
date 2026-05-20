import { AdminChrome } from '@/modules/admin/ui/layout/adminChrome';
import { useAdminTicketsPanel } from '@/modules/admin/widgets/admin-tickets-panel/model/useAdminTicketsPanel';
import { AdminTicketsPanel } from '@/modules/admin/widgets/admin-tickets-panel/ui/adminTicketsPanel';

export function AdminTicketsPage() {
	const vm = useAdminTicketsPanel();

	return (
		<AdminChrome
			title="Тикеты поддержки"
			subtitle="Обращения пользователей"
		>
			<AdminTicketsPanel {...vm} />
		</AdminChrome>
	);
}
