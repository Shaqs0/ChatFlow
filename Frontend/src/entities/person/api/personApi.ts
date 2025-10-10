import { createEffect } from 'effector';
import { api } from '../../../shared/api/baseQuery';
import type { PersonSummary } from '../types/person.types';

export const fetchPersonSummaryFx = createEffect<string, PersonSummary>(async (personId) => {
	const { data } = await api.get(`/profiles/${personId}/summary`);
	console.log(data);
	return data.data;
});
