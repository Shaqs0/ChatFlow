import { createStore } from 'effector';
import type { PersonSummary } from '@/entities/person/types/person.types';
import { fetchPersonSummaryFx } from '@/entities/person/api/personApi';

type PersonMap = Record<string, PersonSummary>;

export const $persons = createStore<PersonMap>({})
	.on(fetchPersonSummaryFx.done, (state, { params: personId, result: person }) => ({
		...state,
		[personId]: person, 
	}));
