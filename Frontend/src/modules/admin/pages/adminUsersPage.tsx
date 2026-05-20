import { AdminChrome } from '@/modules/admin/ui/layout/adminChrome';
import { AdminUsersPanel } from '@/modules/admin/widgets/admin-users-panel/ui/adminUsersPanel';

export function AdminUsersPage() {
	return (
		<AdminChrome title="Управление пользователями">
			<AdminUsersPanel />
		</AdminChrome>
	);
}
