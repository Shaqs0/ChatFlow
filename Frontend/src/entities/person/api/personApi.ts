import { createEffect } from 'effector';
import { api } from '@/shared/api/baseQuery';
import type { PersonSummary } from '@/entities/person/types/person.types';

export const fetchPersonSummaryFx = createEffect<string, PersonSummary>(async (personId) => {
	const { data } = await api.get(`/profiles/${personId}/summary`);
	return data.data;
});
