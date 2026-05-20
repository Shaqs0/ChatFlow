import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { adminGetUser, adminListUsers, adminResetUserPassword } from '@/modules/admin/api/adminUsersApi';
import type { AdminUserListItem } from '@/modules/admin/model/types';
import { ADMIN_USERS_PAGE_SIZE } from '@/modules/admin/entities/admin-user';
import { useAdminBanActions } from '@/modules/admin/features/admin-user-moderation';
import { adminApiUrl } from '@/shared/config/env';

export function useAdminUsersPanel() {
	const { handleBan, handleUnban, invalidateUsers } = useAdminBanActions();
	const [searchInput, setSearchInput] = useState('');
	const [debouncedQuery, setDebouncedQuery] = useState('');
	const [offset, setOffset] = useState(0);
	const [pwdRow, setPwdRow] = useState<AdminUserListItem | null>(null);

	const configOk = Boolean(adminApiUrl);

	useEffect(() => {
		const t = window.setTimeout(() => setDebouncedQuery(searchInput.trim()), 400);
		return () => window.clearTimeout(t);
	}, [searchInput]);

	useEffect(() => {
		setOffset(0);
	}, [debouncedQuery]);

	const listQuery = useQuery({
		queryKey: ['admin', 'users', 'list', debouncedQuery, offset, ADMIN_USERS_PAGE_SIZE],
		queryFn: () =>
			adminListUsers({
				limit: ADMIN_USERS_PAGE_SIZE,
				offset,
				query: debouncedQuery || undefined,
			}),
		enabled: configOk,
		staleTime: 15_000,
	});

	const detailForPwd = useQuery({
		queryKey: ['admin', 'user-detail', pwdRow?.personId],
		queryFn: () => adminGetUser(pwdRow!.personId),
		enabled: !!pwdRow && configOk,
		staleTime: 60_000,
	});

	const rows = listQuery.data?.items ?? [];
	const total = listQuery.data?.total ?? 0;
	const from = total === 0 ? 0 : offset + 1;
	const to = offset + rows.length;

	const submitPasswordReset = async (pwd: string) => {
		if (!pwdRow) return;
		const temp = await adminResetUserPassword(pwdRow.personId, pwd);
		toast.success(`Пароль обновлён. Временный пароль: ${temp}`, { autoClose: 12_000 });
		await invalidateUsers();
	};

	return {
		configOk,
		searchInput,
		setSearchInput,
		offset,
		setOffset,
		pwdRow,
		setPwdRow,
		listQuery,
		detailForPwd,
		rows,
		total,
		from,
		to,
		handleBan,
		handleUnban,
		submitPasswordReset,
		closePasswordModal: () => setPwdRow(null),
		pageSize: ADMIN_USERS_PAGE_SIZE,
	};
}
