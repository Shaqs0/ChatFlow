import { formatRelativeTimeRu } from '@/shared/lib/formatRelativeTimeRu';
import type { AdminUserListItem } from '@/modules/admin/model/types';
import { isAdminUserBlocked } from '@/modules/admin/entities/admin-user';

export function AdminUserActivityCell({ row }: { row: AdminUserListItem }) {
	if (row.isOnline) return <span className="text-emerald-600">В сети</span>;
	if (row.lastSeenAt) return <span className="text-slate-600">{formatRelativeTimeRu(row.lastSeenAt)}</span>;
	return <span className="text-slate-400">—</span>;
}

export function AdminUserStatusCell({ row }: { row: AdminUserListItem }) {
	const blocked = isAdminUserBlocked(row.accountState);
	if (blocked) {
		return <span className="text-sm font-medium text-slate-700">Забанен</span>;
	}
	return (
		<span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/90">
			Активен
		</span>
	);
}
