import { useEffect } from 'react';
import { useUnit } from 'effector-react';
import { $persons } from '@/entities/person/model/store';
import { fetchPersonSummaryFx } from '@/entities/person/api/personApi';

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
