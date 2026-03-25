import { motion, AnimatePresence } from 'framer-motion';
import { useUnit } from 'effector-react';
import { useState } from 'react';
import {
	$isSearchSidebarOpen,
	$query,
	queryChanged,
	searchSidebarClosed,
} from '../model/sidebar';
import { GroupCard, ChannelCard } from '../../../entities';
import { useSearchResults } from '../../search/model/search';
import { UserCardWithOpenChat } from '../../openChat/ui/UserCardWithOpenChat';

type Filter = 'user' | 'group' | 'channel';

export function SearchPanel() {
	const [isOpen, query, setQuery, closeSearch] = useUnit([
		$isSearchSidebarOpen,
		$query,
		queryChanged,
		searchSidebarClosed,
	]);

	const { data, isLoading, isError } = useSearchResults(query);
	const [activeFilter, setActiveFilter] = useState<Filter>('user');

	const results = data?.data?.search ?? { user: [], group: [], channel: [] };

	const filters: { key: Filter; label: string }[] = [
		{ key: 'user', label: 'Люди' },
		{ key: 'group', label: 'Группы' },
		{ key: 'channel', label: 'Каналы' },
	];

	const hasResults =
		(results.user?.length ?? 0) +
		(results.group?.length ?? 0) +
		(results.channel?.length ?? 0) > 0;

	const renderResults = () => {
		if (!hasResults) return null;

		switch (activeFilter) {
			case 'user':
				return results.user.map((u: any) => (
					<div
						key={u.personId}
						onClick={() => {
							closeSearch();
						}}
					>
						<UserCardWithOpenChat
							personId={u.personId}
							avatar={`https://ui-avatars.com/api/?name=${u.name}+${u.surname}`}
							name={`${u.name} ${u.surname}`}
							username={u.tag.replace('@', '')}
						/>
					</div>
				));

			case 'group':
				return results.group.map((g: any) => (
					<GroupCard
						key={g.groupId}
						title={g.title ?? 'Группа'}
						membersCount={g.membersCount ?? 0}
					/>
				));

			case 'channel':
				return results.channel.map((c: any) => (
					<ChannelCard
						key={c.channelId}
						title={c.title ?? 'Канал'}
						description={c.description ?? ''}
					/>
				));

			default:
				return null;
		}
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<motion.div
					initial={{ y: -30, opacity: 0 }}
					animate={{ y: 0, opacity: 1 }}
					exit={{ y: -30, opacity: 0 }}
					transition={{ duration: 0.25 }}
					className="absolute top-12 right-0 left-0 flex h-[94.6vh] flex-col rounded-lg bg-[#E9EEF5] shadow-lg"
				>
					<div className="p-3">
						<input
							type="text"
							placeholder="Поиск..."
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							className="h-[30px] w-full rounded-lg border border-gray-300 bg-white p-2 outline-none"
						/>
					</div>

					{isLoading && (
						<div className="p-3 text-center text-gray-500">Загрузка...</div>
					)}

					{isError && (
						<div className="p-3 text-center text-red-500">
							Ошибка загрузки результатов
						</div>
					)}

					{hasResults && (
						<>
							<div className="mb-2 flex items-center justify-center gap-2 px-3">
								{filters.map((f) => {
									const count = results[f.key]?.length ?? 0;
									const disabled = count === 0;

									return (
										<button
											key={f.key}
											disabled={disabled}
											onClick={() => setActiveFilter(f.key)}
											className={`rounded-full px-3 py-1 text-sm font-medium transition
												${activeFilter === f.key
													? 'bg-[var(--color-primary-blue)] text-white'
													: 'bg-white text-black hover:bg-gray-100'}
												${disabled ? 'cursor-not-allowed bg-gray-200 text-gray-400' : ''}
											`}
										>
											{f.label}
										</button>
									);
								})}
							</div>

							<div className="flex-1 space-y-2 overflow-y-auto px-3 pb-3">
								{renderResults()}
							</div>
						</>
					)}

					{!isLoading && query.length > 0 && !hasResults && (
						<div className="p-3 text-center text-gray-400">Ничего не найдено</div>
					)}
				</motion.div>
			)}
		</AnimatePresence>
	);
}
