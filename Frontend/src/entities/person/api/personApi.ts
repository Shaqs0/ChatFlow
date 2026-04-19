import { createEffect } from 'effector';
import { api } from '../../../shared/api/baseQuery';
import type { PersonSummary, PersonProfile, PersonImage } from '../types/person.types';

export const fetchPersonSummaryFx = createEffect<string, PersonSummary>(async (personId) => {
	const { data } = await api.get(`/profiles/${personId}/summary`);
	return data.data;
});

export const fetchPersonProfileFx = createEffect<string, PersonProfile>(async (personId) => {
	const { data } = await api.get(`/profiles/${personId}`);
	return data.data;
});

export const fetchPersonImagesFx = createEffect<string, PersonImage[]>(async (personId) => {
	const { data } = await api.get(`/profiles/${personId}/images`);
	return data.data ?? [];
});
