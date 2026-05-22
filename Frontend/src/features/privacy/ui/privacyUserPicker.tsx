import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUnit } from 'effector-react';
import { searchRequest } from '@/entities/search/api/request';
import type { SearchUser } from '@/entities/search/api/search';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { buildUiAvatarsUrl } from '@/shared/lib/buildUiAvatarsUrl';
import { $auth } from '@/features/auth/model/auth';
import { privacyAtHandle } from '@/features/privacy/lib/privacyAtHandle';

function searchUserPrimaryName(u: SearchUser, fallbackLabel: string): string {
	const name = [u.name, u.surname].filter(Boolean).join(' ').trim();
	if (name) return name;
	return fallbackLabel;
}

function ListChip({
	personId,
	onRemove,
}: {
	personId: string;
	onRemove: () => void;
}) {
	const { t } = useTranslation();
	const person = usePerson(personId);
	const displayName = (() => {
		if (!person) return t('privacy.picker.user');
		const n = formatPersonName(person).trim();
		if (n) return n;
		return t('privacy.picker.unnamedUser');
	})();
	const handle = privacyAtHandle(person?.tag, personId);
	const avatarUrl = person?.image?.url || buildUiAvatarsUrl(displayName, { maxNameLength: 24 });

	return (
		<li className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/90 py-1.5 pl-2 pr-1 dark:border-slate-600/60 dark:bg-slate-800/50">
			<img src={avatarUrl} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
			<div className="min-w-0 flex-1">
				<p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">{displayName}</p>
				<p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{handle}</p>
			</div>
			<button
				type="button"
				onClick={onRemove}
				className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
			>
				{t('privacy.picker.remove')}
			</button>
		</li>
	);
}

type PrivacyUserPickerProps = {
	value: string[];
	onChange: (next: string[]) => void;
	excludePersonIds?: readonly string[];
};

const SEARCH_DEBOUNCE_MS = 320;

export function PrivacyUserPicker({ value, onChange, excludePersonIds = [] }: PrivacyUserPickerProps) {
	const { t } = useTranslation();
	const auth = useUnit($auth);
	const meId = auth?.personId ?? '';

	const exclude = useCallback(
		(pid: string) => {
			if (!pid) return true;
			if (pid === meId) return true;
			return excludePersonIds.includes(pid);
		},
		[meId, excludePersonIds],
	);

	const [query, setQuery] = useState('');
	const [debounced, setDebounced] = useState('');
	const [results, setResults] = useState<SearchUser[]>([]);
	const [loading, setLoading] = useState(false);
	const [open, setOpen] = useState(false);
	const rootRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const tmr = window.setTimeout(() => setDebounced(query.trim()), SEARCH_DEBOUNCE_MS);
		return () => window.clearTimeout(tmr);
	}, [query]);

	useEffect(() => {
		let cancelled = false;
		if (!debounced) {
			setResults([]);
			setLoading(false);
			return;
		}
		setLoading(true);
		void searchRequest(debounced)
			.then((raw) => {
				if (cancelled) return;
				const users = raw?.data?.search?.user;
				setResults(Array.isArray(users) ? users : []);
			})
			.catch(() => {
				if (!cancelled) setResults([]);
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [debounced]);

	useEffect(() => {
		const onDoc = (e: MouseEvent) => {
			if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener('mousedown', onDoc);
		return () => document.removeEventListener('mousedown', onDoc);
	}, []);

	const addId = (personId: string) => {
		const id = personId.trim();
		if (!id || exclude(id) || value.includes(id)) return;
		onChange([...value, id]);
		setQuery('');
		setDebounced('');
		setResults([]);
		setOpen(false);
	};

	const filteredResults = results.filter((u) => !exclude(u.personId) && !value.includes(u.personId));

	return (
		<div ref={rootRef} className="relative flex flex-col gap-2">
			<div className="relative">
				<input
					type="search"
					autoComplete="off"
					value={query}
					onChange={(e) => {
						setQuery(e.target.value);
						setOpen(true);
					}}
					onFocus={() => setOpen(true)}
					placeholder={t('privacy.picker.searchPlaceholder')}
					className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-500/60 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-600/60 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder:text-slate-600"
				/>
				{open && debounced && (
					<div className="absolute left-0 right-0 top-[calc(100%+4px)] z-20 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-600 dark:bg-slate-900">
						{loading ? (
							<p className="px-3 py-2 text-xs text-slate-500">{t('search.loading')}</p>
						) : filteredResults.length === 0 ? (
							<p className="px-3 py-2 text-xs text-slate-500">{t('privacy.picker.noResults')}</p>
						) : (
							<ul className="py-0.5">
								{filteredResults.map((u) => (
									<li key={u.personId}>
										<button
											type="button"
											onClick={() => addId(u.personId)}
											className="flex w-full flex-col gap-0.5 px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/80"
										>
											<span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
												{searchUserPrimaryName(u, t('privacy.picker.user'))}
											</span>
											<span className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
												{privacyAtHandle(u.tag, u.personId)}
											</span>
										</button>
									</li>
								))}
							</ul>
						)}
					</div>
				)}
			</div>

			{value.length === 0 ? (
				<p className="text-xs text-slate-500 dark:text-slate-500">{t('privacy.picker.emptyList')}</p>
			) : (
				<ul className="flex flex-col gap-2">
					{value.map((id) => (
						<ListChip key={id} personId={id} onRemove={() => onChange(value.filter((x) => x !== id))} />
					))}
				</ul>
			)}
		</div>
	);
}
