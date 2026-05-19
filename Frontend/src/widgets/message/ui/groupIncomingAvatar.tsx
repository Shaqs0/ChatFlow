import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { openPersonInfo } from '@/features/viewPersonInfo/model/viewPersonStore';

type Props = {
	personId: string;
};

export function GroupIncomingAvatar({ personId }: Props) {
	const person = usePerson(personId);
	const fullName = formatPersonName(person, '');
	const avatar =
		person?.image?.url ||
		`https://ui-avatars.com/api/?name=${encodeURIComponent(fullName || '?')}&background=E9EEF5&color=1D4ED8`;

	return (
		<button
			type="button"
			onClick={(e) => {
				e.stopPropagation();
				openPersonInfo(personId);
			}}
			className="h-11 w-11 shrink-0 rounded-full p-0 shadow-md ring-2 ring-white transition hover:opacity-90 hover:ring-sky-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:ring-slate-800/90"
			aria-label={fullName || personId}
		>
			<img src={avatar} alt="" className="h-full w-full rounded-full object-cover" />
		</button>
	);
}
