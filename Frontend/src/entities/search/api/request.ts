import { api } from '../../../shared/api/baseQuery';
import type { SearchResponse } from './search';


export async function searchRequest(query: string) {
	if (!query.trim()) return null;

	const res = await api.get<SearchResponse>('/search', {
		params: { query },
	});

	return res.data;
}
