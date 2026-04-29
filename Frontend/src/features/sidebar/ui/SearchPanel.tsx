import { motion, AnimatePresence } from 'framer-motion';
import { useUnit } from 'effector-react';
import { useState } from 'react';
import {
	$isSearchSidebarOpen,
	$query,
	queryChanged,
	searchSidebarClosed,
} from '../model/sidebar';
import { $auth } from '@/features/auth/model/auth';
import { useSearchPanelResults, type SearchFilter } from '../model/searchPanel';
import { SearchFilters } from './search-panel/SearchFilters';
import { SearchResultsList } from './search-panel/SearchResultsList';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon } from '@/shared/ui/icons/ActionIcons';

export function SearchPanel() {
	const { t } = useTranslation();
	const [isOpen, query, setQuery, closeSearch] = useUnit([
		$isSearchSidebarOpen,
		$query,
		queryChanged,
		searchSidebarClosed,
	]);
	const auth = useUnit($auth);

	const { results, hasResults, isLoading, isError } = useSearchPanelResults(
		query,
		auth?.personId,
	);
	const [activeFilter, setActiveFilter] = useState<SearchFilter>('user');

	const filters: { key: SearchFilter; label: string }[] = [
		{ key: 'user', label: t('search.people') },
		{ key: 'group', label: t('search.groups') },
		{ key: 'channel', label: t('search.channels') },
	];
	const countByFilter = {
		user: results.user.length,
		group: results.group.length,
		channel: results.channel.length,
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<motion.div
					initial={{ y: -30, opacity: 0 }}
					animate={{ y: 0, opacity: 1 }}
					exit={{ y: -30, opacity: 0 }}
					transition={{ duration: 0.25 }}
					className="z-30 flex h-full min-h-0 max-h-full flex-col overflow-hidden bg-[#E9EEF5] shadow-lg dark:bg-slate-900 max-md:fixed max-md:inset-0 max-md:z-[55] max-md:h-[100dvh] max-md:max-h-[100dvh] max-md:w-full max-md:rounded-none md:absolute md:inset-0"
				>
					<div className="flex shrink-0 items-center gap-2 border-b border-slate-200/80 bg-[#E9EEF5] px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] dark:border-slate-700/50 dark:bg-slate-900 md:hidden">
						<button
							type="button"
							onClick={closeSearch}
							className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 transition hover:bg-white/80 dark:text-slate-200 dark:hover:bg-slate-800"
							aria-label={t('chat.backToList')}
						>
							<ChevronLeftIcon className="h-6 w-6" />
						</button>
						<h2 className="min-w-0 truncate text-base font-semibold text-slate-900 dark:text-slate-100">
							{t('search.panelTitle')}
						</h2>
					</div>
					<div className="shrink-0 p-3">
						<input
							type="text"
							placeholder={t('search.placeholder')}
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							className="h-[30px] w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2 outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
						/>
					</div>

					{isLoading && (
						<div className="shrink-0 p-3 text-center text-gray-500 dark:text-slate-400">{t('search.loading')}</div>
					)}

					{isError && (
						<div className="shrink-0 p-3 text-center text-red-500">{t('search.loadError')}</div>
					)}

					{hasResults && (
						<div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
							<SearchFilters
								filters={filters}
								activeFilter={activeFilter}
								countByFilter={countByFilter}
								onSelect={setActiveFilter}
							/>

							<div className="min-h-0 min-w-0 flex-1 space-y-2 overflow-y-auto overflow-x-hidden px-3 pb-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
								<SearchResultsList
									activeFilter={activeFilter}
									results={results}
									onUserSelected={closeSearch}
									defaultGroupTitle={t('search.defaultGroupTitle')}
									defaultChannelTitle={t('search.defaultChannelTitle')}
								/>
							</div>
						</div>
					)}

					{!isLoading && query.length > 0 && !hasResults && (
						<div className="shrink-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-gray-400 dark:text-slate-500">
							{t('search.nothingFound')}
						</div>
					)}
				</motion.div>
			)}
		</AnimatePresence>
	);
}
