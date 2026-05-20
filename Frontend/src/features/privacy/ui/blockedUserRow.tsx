import { useTranslation } from 'react-i18next';
import { usePerson } from '@/entities/person/model/usePerson';
import { buildUiAvatarsUrl } from '@/shared/lib/buildUiAvatarsUrl';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { openPersonInfo } from '@/features/viewPersonInfo/model/viewPersonStore';

type Props = {
	personId: string;
	onUnblock: () => void;
	unblockDisabled: boolean;
};

export function BlockedUserRow({ personId, onUnblock, unblockDisabled }: Props) {
	const { t } = useTranslation();
	const person = usePerson(personId);
	const displayName = formatPersonName(person, personId).trim() || personId;
	const avatarUrl = person?.image?.url || buildUiAvatarsUrl(displayName, { maxNameLength: 24 });

	return (
		<li className="flex items-stretch gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-sm dark:border-slate-600/50 dark:bg-slate-800/40 sm:gap-3 sm:p-3">
			<button
				type="button"
				onClick={() => openPersonInfo(personId)}
				className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-1 py-0.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-700/50"
			>
				<img src={avatarUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-600" />
				<div className="min-w-0 flex-1">
					<p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{displayName}</p>
					<p className="truncate text-xs text-slate-500 dark:text-slate-400">{t('privacy.blockedUserOpenProfile')}</p>
				</div>
			</button>
			<button
				type="button"
				onClick={(e) => {
					e.stopPropagation();
					onUnblock();
				}}
				disabled={unblockDisabled}
				className="shrink-0 self-center rounded-xl border border-slate-200/90 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
			>
				{t('privacy.unblock')}
			</button>
		</li>
	);
}
