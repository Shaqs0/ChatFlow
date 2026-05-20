import { SearchIcon } from '@/shared/assets';
import { BellIcon } from '@/shared/ui/icons/actionIcons';

type Props = {
	search: string;
	onSearchChange: (value: string) => void;
};

export function ComplaintsToolbar({ search, onSearchChange }: Props) {
	return (
		<div className="flex flex-wrap items-center gap-3">
			<div className="relative min-w-[200px] max-w-md flex-1">
				<SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
				<input
					type="search"
					value={search}
					onChange={(e) => onSearchChange(e.target.value)}
					placeholder="Поиск отчетов..."
					className="w-full rounded-full border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none ring-sky-500/20 transition focus:border-sky-300 focus:bg-white focus:ring-2"
				/>
			</div>
			<button
				type="button"
				className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-700"
				aria-label="Уведомления"
			>
				<BellIcon className="h-5 w-5" aria-hidden />
			</button>
		</div>
	);
}
