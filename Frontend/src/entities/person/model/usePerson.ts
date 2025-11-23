import { useEffect } from 'react';
import { useUnit } from 'effector-react';
import { $persons } from './store';
import { fetchPersonSummaryFx } from '../api/personApi';

export function usePerson(personId: string) {
	const persons = useUnit($persons);
	const person = persons[personId];

	useEffect(() => {
		if (personId && !person) {
			fetchPersonSummaryFx(personId);
		}
	}, [personId, person]);


	return person;
}
