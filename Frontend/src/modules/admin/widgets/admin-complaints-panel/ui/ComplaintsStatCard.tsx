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
		<div className={`relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm ring-1 ${ring}`}>
			<div className={`absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
				{icon}
			</div>
			<p className="text-sm font-medium text-slate-500">{title}</p>
			<p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
			<p className="mt-1 text-xs text-slate-500">{hint}</p>
		</div>
	);
}
