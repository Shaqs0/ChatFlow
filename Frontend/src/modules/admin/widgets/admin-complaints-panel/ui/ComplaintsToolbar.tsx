import { SearchIcon } from '@/shared/assets';

type Props = {
	search: string;
	onSearchChange: (value: string) => void;
};

export function ComplaintsToolbar({ search, onSearchChange }: Props) {
	return (
		<div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:gap-3">
			<div className="relative min-w-0 flex-1 sm:max-w-md">
				<SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
				<input
					type="search"
					value={search}
					onChange={(e) => onSearchChange(e.target.value)}
					placeholder="Поиск отчетов..."
					className="w-full min-w-0 rounded-full border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none ring-sky-500/20 transition focus:border-sky-300 focus:bg-white focus:ring-2 sm:pr-4"
				/>
			</div>
		</div>
	);
}
