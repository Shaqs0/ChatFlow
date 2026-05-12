import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

import type { ChatHeaderMessageSearchBindings } from '../model/useChatMessageSearch';
import { formatTime } from '@/shared/lib/formatTime';
import { SearchIcon } from '@/shared/assets';
import { ChevronDownIcon, ChevronLeftIcon } from '@/shared/ui/icons/ActionIcons';

/** HTML: выделяем первое совпадение строки запроса (без regex из текста сообщения). */
function HighlightSnippetText({ snippet, query }: { snippet: string; query: string }) {
	const trimmed = query.trim();
	const bodyMuted = 'text-slate-800 dark:text-slate-300';

	if (!trimmed) return <span className={bodyMuted}>{snippet}</span>;

	const lowerSnippet = snippet.toLowerCase();
	const lowerQ = trimmed.toLowerCase();
	const idx = lowerSnippet.indexOf(lowerQ);

	if (idx < 0) return <span className={bodyMuted}>{snippet}</span>;

	const before = snippet.slice(0, idx);
	const matchText = snippet.slice(idx, idx + trimmed.length);
	const after = snippet.slice(idx + trimmed.length);

	return (
		<>
			<span className={bodyMuted}>{before}</span>
			<mark
				className={clsx(
					'mx-0.5 inline rounded px-1 py-0.5 align-baseline font-semibold',
					'text-amber-950 bg-amber-200/95 ring-1 ring-amber-300/55',
					'dark:bg-amber-500/28 dark:text-amber-50 dark:ring-amber-400/40',
				)}
			>
				{matchText}
			</mark>
			<span className={bodyMuted}>{after}</span>
		</>
	);
}

type Props = { bindings: ChatHeaderMessageSearchBindings };

export function ChatHeaderMessageSearchRow({ bindings }: Props) {
	const { t } = useTranslation();
	const {
		open,
		query,
		setQuery,
		close,
		matchesCount,
		matchOrdinalLabel,
		canPrevMatch,
		canNextMatch,
		goOlderMatch,
		goNewerMatch,
		loadOlderAndRefresh,
		loadingOlderForSearch,
		showLoadOlderHint,
		currentMatchSnippet,
		currentMatchCreated,
		loadingMessages,
	} = bindings;

	const timeLabel = useMemo(
		() => (currentMatchCreated != null ? formatTime(currentMatchCreated) : null),
		[currentMatchCreated],
	);

	const showPreview = Boolean(currentMatchSnippet != null && matchesCount > 0);

	if (!open) return null;

	const ambiguousLoad = Boolean(query.trim()) && loadingMessages && matchesCount === 0;
	const showSearchSpinner = ambiguousLoad;

	return (
		<div className="border-b border-slate-200/80 bg-white/90 px-3 py-2 backdrop-blur-sm dark:border-transparent dark:bg-transparent dark:backdrop-blur-none">
			<div className="flex items-center gap-2">
				<div className="relative min-w-0 flex-1">
					<SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400 dark:text-slate-500" aria-hidden />
					<input
						type="search"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder={t('chat.messageSearch.placeholder')}
						className="h-10 w-full rounded-lg border border-slate-200 bg-white/95 pl-9 pr-9 text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none ring-0 placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 dark:border-slate-600/35 dark:bg-transparent dark:text-slate-100 dark:placeholder:text-slate-500 dark:shadow-none dark:focus:border-sky-400 dark:focus:ring-sky-400/25"
						autoFocus
						enterKeyHint="search"
						autoComplete="off"
						autoCorrect="off"
						spellCheck={false}
					/>
					{showSearchSpinner && (
						<div
							className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2"
							aria-hidden
						>
							<div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-sky-600 dark:border-slate-500 dark:border-t-sky-400" />
						</div>
					)}
				</div>

				<div className="flex shrink-0 items-center gap-1">
					<button
						type="button"
						onClick={goOlderMatch}
						disabled={!canPrevMatch}
						className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600/35 dark:bg-transparent dark:text-slate-200 dark:shadow-none dark:hover:bg-white/[0.06] dark:disabled:hover:bg-transparent"
						aria-label={t('chat.messageSearch.prevMatch')}
						title={t('chat.messageSearch.prevMatch')}
					>
						<ChevronLeftIcon className="h-5 w-5 text-current" aria-hidden />
					</button>
					<button
						type="button"
						onClick={goNewerMatch}
						disabled={!canNextMatch}
						className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600/35 dark:bg-transparent dark:text-slate-200 dark:shadow-none dark:hover:bg-white/[0.06] dark:disabled:hover:bg-transparent"
						aria-label={t('chat.messageSearch.nextMatch')}
						title={t('chat.messageSearch.nextMatch')}
					>
						<ChevronLeftIcon className="h-5 w-5 -scale-x-100 text-current" aria-hidden />
					</button>
					<button
						type="button"
						onClick={close}
						className="inline-flex h-10 min-w-[3.25rem] items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:bg-slate-50 dark:border-slate-600/35 dark:bg-transparent dark:text-slate-200 dark:shadow-none dark:hover:bg-white/[0.06]"
						aria-label={t('chat.messageSearch.close')}
					>
						{t('common.close')}
					</button>
				</div>
			</div>

			<div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12px] text-slate-600 dark:text-slate-400">
				<div className="min-w-0">
					{query.trim().length === 0 ? (
						<span className="text-slate-400 dark:text-slate-500">{t('chat.messageSearch.placeholder')}</span>
					) : ambiguousLoad ? (
						<span className="text-slate-400 dark:text-slate-500">{t('common.loading')}</span>
					) : matchesCount > 0 ? (
						<span className="tabular-nums">{matchOrdinalLabel}</span>
					) : (
						<span className="text-amber-700 dark:text-amber-400">{t('chat.messageSearch.noMatches')}</span>
					)}
				</div>

				{showLoadOlderHint ? (
					<button
						type="button"
						onClick={loadOlderAndRefresh}
						disabled={loadingOlderForSearch}
						className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-sky-300"
					>
						{loadingOlderForSearch ? (
							<div className="h-3.5 w-3.5 shrink-0">
								<div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-sky-300 border-t-sky-700 dark:border-sky-600 dark:border-t-sky-300" />
							</div>
						) : (
							<ChevronDownIcon className="h-3.5 w-3.5 shrink-0 text-current" aria-hidden />
						)}
						{t('chat.messageSearch.loadOlder')}
					</button>
				) : null}
			</div>

			{showPreview && currentMatchSnippet != null && (
				<div
					className={clsx(
						'mt-2 rounded-xl px-3 py-2.5',
						'border border-amber-300/80 bg-gradient-to-b from-amber-50/95 to-white/90',
						'shadow-[0_0_0_1px_rgba(251,191,36,0.25),0_8px_24px_-8px_rgba(245,158,11,0.35)]',
						'dark:border-slate-600/50 dark:[background-image:none] dark:bg-slate-950/95',
						'dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.055),0_10px_28px_-14px_rgba(0,0,0,0.4)]',
					)}
					role="status"
					aria-live="polite"
				>
					<div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
						<span className="text-[11px] font-semibold uppercase tracking-wide text-amber-800/90 dark:text-sky-400/95">
							{t('chat.messageSearch.foundMessage')}
						</span>
						{timeLabel ? (
							<span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-500">{timeLabel}</span>
						) : null}
					</div>
					<p className="whitespace-pre-wrap break-words text-sm leading-snug text-slate-900 dark:text-slate-100">
						<HighlightSnippetText snippet={currentMatchSnippet} query={query} />
					</p>
				</div>
			)}
		</div>
	);
}
