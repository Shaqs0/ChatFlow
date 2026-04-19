import { useQuery } from '@tanstack/react-query';
import { api } from '../../../shared/api/baseQuery';

export interface SearchUser {
	personId: string;
	name: string;
	surname: string;
	tag: string;
}

export interface SearchGroup {
	groupId: string;
	title?: string;
	membersCount?: number;
}

export interface SearchChannel {
	channelId: string;
	title?: string;
	description?: string;
}

export interface SearchResults {
	user: SearchUser[];
	group: SearchGroup[];
	channel: SearchChannel[];
}

export interface SearchResponse {
	data: {
		search: SearchResults;
		count: number;
	};
}

export function useSearchResults(query: string) {
	return useQuery<SearchResponse>({
		queryKey: ['search', query],
		queryFn: async () => {
			if (!query) {
				return {
					data: { search: { user: [], group: [], channel: [] }, count: 0 },
				};
			}

			const res = await api.get<SearchResponse>('/search', { params: { query } });
			return res.data;
		},
		enabled: !!query,
		staleTime: 10_000,
	});
}
