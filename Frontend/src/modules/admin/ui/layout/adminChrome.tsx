import type { ReactNode } from 'react';
import { AdminSidebar } from '@/modules/admin/ui/layout/adminSidebar';

type Props = {
	title: string;
	subtitle?: string;
	headerRight?: ReactNode;
	children: ReactNode;
};

export function AdminChrome({ title, subtitle, headerRight, children }: Props) {
	return (
		<div className="flex min-h-[100dvh] w-full bg-[#f3f4f6] text-slate-900">
			<AdminSidebar />
			<div className="flex min-h-0 min-w-0 flex-1 flex-col">
				<header className="shrink-0 border-b border-slate-200/90 bg-white/90 px-6 py-5 backdrop-blur-sm">
					<div className={`flex flex-wrap justify-between gap-4 ${subtitle ? 'items-start' : 'items-center'}`}>
						<div>
							<h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>
							{subtitle ? <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p> : null}
						</div>
						{headerRight ? <div className="flex shrink-0 items-center gap-2">{headerRight}</div> : null}
					</div>
				</header>
				<main className="min-h-0 flex-1 overflow-auto p-6">{children}</main>
			</div>
		</div>
	);
}
