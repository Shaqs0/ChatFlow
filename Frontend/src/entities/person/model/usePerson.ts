import { useEffect } from 'react';
import { useUnit } from 'effector-react';
import { $persons } from './store';
import { fetchPersonSummaryFx } from '../api/personApi';

export function usePerson(personId: string) {
	const persons = useUnit($persons);
	const person = persons[personId];
	console.log('person from usePerson', person);

	useEffect(() => {
		if (!person) fetchPersonSummaryFx(personId);
	}, [personId]);

	return person;
}
