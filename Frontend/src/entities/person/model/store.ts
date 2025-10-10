import { createStore } from 'effector';
import type { PersonSummary } from '../types/person.types';
import { fetchPersonSummaryFx } from '../api/personApi';

type PersonMap = Record<string, PersonSummary>;

export const $persons = createStore<PersonMap>({})
	.on(fetchPersonSummaryFx.done, (state, { params: personId, result: person }) => ({
		...state,
		[personId]: person, 
	}));
