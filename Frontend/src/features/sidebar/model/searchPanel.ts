import { useMemo } from 'react';
import { useSearchResults } from '@/features/search/model/search';
import { buildSearchPanelResults } from '@/features/sidebar/lib/buildSearchPanelResults';

export type SearchFilter = 'user' | 'group';

export function useSearchPanelResults(query: string, currentPersonId?: string) {
	const { data, isLoading, isError } = useSearchResults(query);

	const { results, hasResults } = useMemo(
		() => buildSearchPanelResults(data?.data?.search, currentPersonId),
		[data?.data?.search, currentPersonId],
	);

	return {
		results,
		hasResults,
		isLoading,
		isError,
	};
}
