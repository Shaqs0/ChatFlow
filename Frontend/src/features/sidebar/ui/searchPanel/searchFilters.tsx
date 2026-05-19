import type { SearchFilter } from '../../model/searchPanel';

type SearchFilterItem = {
	key: SearchFilter;
	label: string;
};

type SearchFiltersProps = {
	filters: SearchFilterItem[];
	activeFilter: SearchFilter;
	countByFilter: Record<SearchFilter, number>;
	onSelect: (filter: SearchFilter) => void;
};

export function SearchFilters({
	filters,
	activeFilter,
	countByFilter,
	onSelect,
}: SearchFiltersProps) {
	return (
		<div className="mb-2 flex items-center justify-center gap-2 px-3">
			{filters.map((filter) => {
				const count = countByFilter[filter.key] ?? 0;
				const disabled = count === 0;

				return (
					<button
						key={filter.key}
						disabled={disabled}
						onClick={() => onSelect(filter.key)}
						type="button"
						className={`rounded-full px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40
							${activeFilter === filter.key
								? 'bg-brand-primary text-white shadow-sm ring-1 ring-brand-primary/30 dark:ring-brand-primary/40'
								: 'bg-white/95 text-slate-700 shadow-sm ring-1 ring-slate-200/90 hover:bg-white hover:ring-slate-300/90 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600/70 dark:hover:bg-slate-800/90 dark:hover:ring-slate-500'}
							${disabled ? 'cursor-not-allowed bg-slate-200/90 text-slate-400 ring-slate-200 shadow-none dark:bg-slate-800/40 dark:text-slate-600 dark:ring-slate-700' : ''}
						`}
					>
						{filter.label}
					</button>
				);
			})}
		</div>
	);
}
