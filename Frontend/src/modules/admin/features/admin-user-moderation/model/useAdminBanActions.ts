import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { adminBanUser, adminUnbanUser } from '@/modules/admin/api/adminUsersApi';
import type { AdminUserListItem } from '@/modules/admin/model/types';
import { formatAdminUserDisplayName } from '@/modules/admin/entities/admin-user';

const ADMIN_USERS_QUERY_KEY = ['admin', 'users'] as const;

export function useAdminBanActions() {
	const queryClient = useQueryClient();

	const invalidateUsers = () => queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY });

	const handleBan = async (row: AdminUserListItem) => {
		const name = formatAdminUserDisplayName(row);
		if (!window.confirm(`Заблокировать пользователя «${name}»?`)) return;
		try {
			await adminBanUser(row.personId);
			toast.success('Пользователь заблокирован.');
			await invalidateUsers();
		} catch {
			toast.error('Не удалось заблокировать.');
		}
	};

	const handleUnban = async (row: AdminUserListItem) => {
		const name = formatAdminUserDisplayName(row);
		if (!window.confirm(`Разблокировать пользователя «${name}»?`)) return;
		try {
			await adminUnbanUser(row.personId);
			toast.success('Блокировка снята.');
			await invalidateUsers();
		} catch {
			toast.error('Не удалось разблокировать.');
		}
	};

	return { handleBan, handleUnban, invalidateUsers };
}
