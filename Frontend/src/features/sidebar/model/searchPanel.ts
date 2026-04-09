import { useMemo } from 'react';
import { useSearchResults, type SearchResults } from '@/features/search/model/search';

export type SearchFilter = 'user' | 'group' | 'channel';

const EMPTY_RESULTS: SearchResults = {
	user: [],
	group: [],
	channel: [],
};

export function useSearchPanelResults(query: string, currentPersonId?: string) {
	const { data, isLoading, isError } = useSearchResults(query);

	const search = data?.data?.search;
	const rawResults: SearchResults = {
		user: Array.isArray(search?.user) ? search.user : EMPTY_RESULTS.user,
		group: Array.isArray(search?.group) ? search.group : EMPTY_RESULTS.group,
		channel: Array.isArray(search?.channel) ? search.channel : EMPTY_RESULTS.channel,
	};
	const filteredUsers = useMemo(
		() => rawResults.user.filter((user) => user.personId !== currentPersonId),
		[rawResults.user, currentPersonId],
	);

	const results = useMemo<SearchResults>(
		() => ({
			user: filteredUsers,
			group: rawResults.group,
			channel: rawResults.channel,
		}),
		[filteredUsers, rawResults.group, rawResults.channel],
	);

	const hasResults =
		results.user.length + results.group.length + results.channel.length > 0;

	return {
		results,
		hasResults,
		isLoading,
		isError,
	};
}
