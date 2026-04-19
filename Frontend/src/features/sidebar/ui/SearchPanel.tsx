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
					className="absolute inset-0 z-30 flex h-full flex-col bg-[#E9EEF5] shadow-lg"
				>
					<div className="p-3">
						<input
							type="text"
							placeholder={t('search.placeholder')}
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							className="h-[30px] w-full rounded-lg border border-gray-300 bg-white p-2 outline-none"
						/>
					</div>

					{isLoading && <div className="p-3 text-center text-gray-500">{t('search.loading')}</div>}

					{isError && (
						<div className="p-3 text-center text-red-500">{t('search.loadError')}</div>
					)}

					{hasResults && (
						<>
							<SearchFilters
								filters={filters}
								activeFilter={activeFilter}
								countByFilter={countByFilter}
								onSelect={setActiveFilter}
							/>

							<div className="flex-1 space-y-2 overflow-y-auto px-3 pb-3">
								<SearchResultsList
									activeFilter={activeFilter}
									results={results}
									onUserSelected={closeSearch}
									defaultGroupTitle={t('search.defaultGroupTitle')}
									defaultChannelTitle={t('search.defaultChannelTitle')}
								/>
							</div>
						</>
					)}

					{!isLoading && query.length > 0 && !hasResults && (
						<div className="p-3 text-center text-gray-400">{t('search.nothingFound')}</div>
					)}
				</motion.div>
			)}
		</AnimatePresence>
	);
}
