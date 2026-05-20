import { Link, useRouterState } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { adminFetchMe } from '@/modules/admin/api/adminAuthApi';
import { AdminNavComplaintsIcon, AdminNavUsersIcon } from '@/modules/admin/assets/icons';
import { ROUTES } from '@/shared/config/routes';
import { ChatBubbleIcon } from '@/shared/ui/icons/actionIcons';

export function AdminSidebar() {
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const { data: me } = useQuery({
		queryKey: ['admin', 'me'],
		queryFn: adminFetchMe,
		staleTime: 60_000,
	});

	const navLink = (to: string, labelDesktop: string, labelCompact: string, icon: ReactNode) => {
		const on = pathname === to;
		return (
			<Link
				to={to}
				title={labelDesktop}
				className={`group flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2 text-center transition-all duration-150 md:w-full md:flex-none md:flex-row md:items-center md:gap-3.5 md:rounded-2xl md:border-l-[3px] md:px-3.5 md:py-3 md:text-left ${
					on
						? 'bg-sky-100/95 text-sky-900 shadow-sm ring-1 ring-sky-200/70 md:border-sky-500 md:bg-gradient-to-r md:from-sky-50 md:to-sky-50/40 md:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65)] md:ring-1 md:ring-sky-200/50'
						: 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 md:border-transparent md:hover:border-slate-200/60 md:hover:bg-slate-50/90'
				}`}
			>
				<span
					className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors md:h-10 md:w-10 ${
						on
							? 'bg-white/90 text-sky-700 shadow-sm ring-1 ring-sky-200/60'
							: 'bg-white/80 text-slate-500 shadow-sm ring-1 ring-slate-200/70 group-hover:text-slate-800'
					}`}
				>
					{icon}
				</span>
				<span className="max-w-[5.5rem] text-[10px] font-semibold leading-tight tracking-tight md:hidden">
					{labelCompact}
				</span>
				<span className="hidden min-w-0 flex-1 text-[13px] font-semibold leading-snug tracking-tight text-balance md:inline">
					{labelDesktop}
				</span>
			</Link>
		);
	};

	return (
		<aside className="order-2 fixed bottom-0 left-0 right-0 z-40 flex h-[4.25rem] items-stretch gap-1 border-t border-slate-200/90 bg-slate-50/95 px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_28px_rgba(15,23,42,0.1)] backdrop-blur-md md:order-1 md:static md:z-auto md:h-auto md:min-h-[100dvh] md:w-[288px] md:shrink-0 md:flex-col md:items-stretch md:justify-start md:gap-0 md:border-r md:border-t-0 md:px-5 md:py-7 md:pb-6 md:shadow-none md:backdrop-blur-none">
			<div className="mb-9 hidden md:block">
				<span className="block bg-gradient-to-r from-violet-600 via-fuchsia-500 to-sky-500 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-[2rem] sm:leading-none">
					ChatFlow
				</span>
				<p className="mt-1.5 text-[13px] font-medium leading-snug text-slate-500">Панель администратора</p>
			</div>

			<nav className="flex min-w-0 flex-1 flex-row items-stretch justify-around gap-1 md:flex-none md:flex-col md:justify-start md:gap-2">
				{navLink(
					ROUTES.adminComplaints,
					'Жалобы',
					'Жалобы',
					<AdminNavComplaintsIcon className="h-5 w-5 shrink-0 md:h-[22px] md:w-[22px]" aria-hidden />,
				)}
				{navLink(
					ROUTES.adminTickets,
					'Тикеты поддержки',
					'Тикеты',
					<ChatBubbleIcon className="h-5 w-5 shrink-0 md:h-[22px] md:w-[22px]" aria-hidden />,
				)}
				{navLink(
					ROUTES.adminUsers,
					'Управление пользователями',
					'Пользователи',
					<AdminNavUsersIcon className="h-5 w-5 shrink-0 md:h-[22px] md:w-[22px]" aria-hidden />,
				)}
			</nav>

			<div className="mt-auto hidden border-t border-slate-200/80 pt-5 md:block">
				<div className="flex items-center gap-3 rounded-2xl border border-slate-200/60 bg-white/70 px-3 py-3 shadow-sm ring-1 ring-slate-100/80">
					<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-bold text-white shadow-md shadow-sky-500/25">
						{(me?.email?.charAt(0) ?? '?').toUpperCase()}
					</div>
					<div className="min-w-0">
						<p className="truncate text-sm font-semibold text-slate-900">Администратор</p>
						<p className="truncate text-xs font-medium text-slate-500">{me?.role ?? '—'}</p>
					</div>
				</div>
			</div>
		</aside>
	);
}
