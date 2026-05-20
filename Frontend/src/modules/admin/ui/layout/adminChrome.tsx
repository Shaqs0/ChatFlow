import type { ReactNode } from 'react';
import { AdminChromeSessionBadge } from '@/modules/admin/ui/layout/adminChromeSessionBadge';
import { AdminSidebar } from '@/modules/admin/ui/layout/adminSidebar';

type Props = {
	title: string;
	subtitle?: string;
	headerRight?: ReactNode;
	children: ReactNode;
};

export function AdminChrome({ title, subtitle, headerRight, children }: Props) {
	return (
		<div className="flex min-h-[100dvh] w-full min-w-0 flex-col bg-[#f3f4f6] text-slate-900 md:flex-row">
			<div className="order-1 flex min-h-0 min-w-0 flex-1 flex-col pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:order-2 md:pb-0">
				<header className="shrink-0 border-b border-slate-200/90 bg-white/90 px-3 py-4 backdrop-blur-sm sm:px-5 sm:py-5 md:px-6">
					<div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start md:justify-between md:gap-4">
						<div className="flex min-w-0 items-start justify-between gap-2 md:block md:max-w-xl">
							<div className="min-w-0">
								<h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{title}</h1>
								{subtitle ? <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p> : null}
							</div>
							<AdminChromeSessionBadge className="shrink-0 md:hidden" />
						</div>
						{headerRight ? (
							<div className="flex w-full min-w-0 shrink-0 flex-wrap items-center gap-2 md:w-auto md:justify-end">
								{headerRight}
							</div>
						) : null}
					</div>
				</header>
				<main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-5 md:p-6">
					{children}
				</main>
			</div>
			<AdminSidebar />
		</div>
	);
}
