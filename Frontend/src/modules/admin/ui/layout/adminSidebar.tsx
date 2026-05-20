import { Link, useRouterState } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { adminFetchMe } from '@/modules/admin/api/adminAuthApi';
import { AdminNavComplaintsIcon, AdminNavUsersIcon } from '@/modules/admin/assets/icons';
import { ROUTES } from '@/shared/config/routes';

export function AdminSidebar() {
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const { data: me } = useQuery({
		queryKey: ['admin', 'me'],
		queryFn: adminFetchMe,
		staleTime: 60_000,
	});

	const navLink = (to: string, label: string, icon: ReactNode) => {
		const on = pathname === to;
		return (
			<Link
				to={to}
				className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
					on
						? 'bg-sky-100 text-sky-800 ring-1 ring-sky-200/80'
						: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
				}`}
			>
				{icon}
				{label}
			</Link>
		);
	};

	return (
		<aside className="flex h-full w-[260px] shrink-0 flex-col border-r border-slate-200/90 bg-slate-50/95 px-4 py-6">
			<div className="mb-8 px-1">
				<span className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-sky-500 bg-clip-text text-xl font-bold tracking-tight text-transparent">
					ChatFlow
				</span>
				<p className="mt-0.5 text-xs text-slate-500">Панель администратора</p>
			</div>

			<nav className="flex flex-col gap-1">
				{navLink(ROUTES.adminComplaints, 'Жалобы', <AdminNavComplaintsIcon className="h-5 w-5 shrink-0 opacity-90" aria-hidden />)}
				{navLink(ROUTES.adminUsers, 'Управление пользователями', <AdminNavUsersIcon className="h-5 w-5 shrink-0 opacity-90" aria-hidden />)}
			</nav>

			<div className="mt-auto border-t border-slate-200/80 pt-4">
				<div className="flex items-center gap-3 rounded-xl px-2 py-2">
					<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-semibold text-white">
						{(me?.email?.charAt(0) ?? '?').toUpperCase()}
					</div>
					<div className="min-w-0">
						<p className="truncate text-sm font-semibold text-slate-900">Администратор</p>
						<p className="truncate text-xs text-slate-500">{me?.role ?? '—'}</p>
					</div>
				</div>
			</div>
		</aside>
	);
}
