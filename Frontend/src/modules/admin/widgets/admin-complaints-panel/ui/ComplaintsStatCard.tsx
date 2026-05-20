import type { ReactNode } from 'react';

type Accent = 'sky' | 'amber' | 'emerald';

type Props = {
	title: string;
	value: string | number;
	hint: string;
	icon: ReactNode;
	accent: Accent;
};

export function ComplaintsStatCard({ title, value, hint, icon, accent }: Props) {
	const ring =
		accent === 'sky' ? 'ring-sky-100' : accent === 'amber' ? 'ring-amber-100' : 'ring-emerald-100';
	const iconBg =
		accent === 'sky'
			? 'bg-sky-50 text-sky-600'
			: accent === 'amber'
				? 'bg-amber-50 text-amber-600'
				: 'bg-emerald-50 text-emerald-600';

	return (
		<div className={`relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm ring-1 sm:p-5 ${ring}`}>
			<div className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl sm:right-4 sm:top-4 sm:h-10 sm:w-10 ${iconBg}`}>
				{icon}
			</div>
			<p className="pr-12 text-xs font-medium text-slate-500 sm:pr-14 sm:text-sm">{title}</p>
			<p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:mt-2 sm:text-3xl">{value}</p>
			<p className="mt-1 text-[11px] text-slate-500 sm:text-xs">{hint}</p>
		</div>
	);
}
