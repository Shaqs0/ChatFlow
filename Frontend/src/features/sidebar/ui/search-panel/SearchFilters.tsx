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
						className={`rounded-full px-3 py-1 text-sm font-medium transition
							${activeFilter === filter.key
								? 'bg-[var(--color-primary-blue)] text-white'
								: 'bg-white text-black hover:bg-gray-100 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'}
							${disabled ? 'cursor-not-allowed bg-gray-200 text-gray-400 dark:bg-slate-800/50 dark:text-slate-600' : ''}
						`}
					>
						{filter.label}
					</button>
				);
			})}
		</div>
	);
}
