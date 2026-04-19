import { createStore } from 'effector';
import type { PersonSummary, PersonProfile, PersonImage } from '../types/person.types';
import { fetchPersonSummaryFx, fetchPersonProfileFx, fetchPersonImagesFx } from '../api/personApi';

type PersonMap = Record<string, PersonSummary>;
type PersonProfileMap = Record<string, PersonProfile>;
type PersonImagesMap = Record<string, PersonImage[]>;

export const $persons = createStore<PersonMap>({})
	.on(fetchPersonSummaryFx.done, (state, { params: personId, result: person }) => ({
		...state,
		[personId]: person, 
	}));

export const $personProfiles = createStore<PersonProfileMap>({})
	.on(fetchPersonProfileFx.done, (state, { params: personId, result: profile }) => ({
		...state,
		[personId]: profile,
	}));

export const $personImages = createStore<PersonImagesMap>({})
	.on(fetchPersonImagesFx.done, (state, { params: personId, result: images }) => ({
		...state,
		[personId]: images,
	}));
