import type { SearchResults } from '@/features/search/model/search';

const empty: SearchResults = {
	user: [],
	group: [],
	channel: [],
};

export type SearchPanelComputed = {
	results: SearchResults;
	hasResults: boolean;
};

export function buildSearchPanelResults(
	search: Partial<SearchResults> | undefined | null,
	currentPersonId?: string,
): SearchPanelComputed {
	const raw: SearchResults = {
		user: Array.isArray(search?.user) ? search.user : empty.user,
		group: Array.isArray(search?.group) ? search.group : empty.group,
		channel: Array.isArray(search?.channel) ? search.channel : empty.channel,
	};
	const user = raw.user.filter((u) => u.personId !== currentPersonId);
	const results: SearchResults = {
		user,
		group: raw.group,
		channel: [],
	};
	const hasResults = results.user.length + results.group.length > 0;
	return { results, hasResults };
}
