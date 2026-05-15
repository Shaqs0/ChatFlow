import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { fetchMessageReadCount } from '@/entities/api/chatRead';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';
import { formatMessengerTime } from '@/shared/lib/messengerTime';
import { ReadIcon } from '@/shared/assets';
import { CheckSingleIcon } from '@/shared/ui/icons/ActionIcons';
import { useMessageReadListQuery } from '@/features/chat-read/model/useMessageReadListQuery';

type Props = {
	chatId: string;
	messageId: string;
	pending?: boolean;
};

export function GroupReadMeta({ chatId, messageId, pending }: Props) {
	const { t } = useTranslation();
	const [panelOpen, setPanelOpen] = useState(false);
	const wrapRef = useRef<HTMLSpanElement>(null);

	const { data: count = 0, isError } = useQuery({
		queryKey: chatReadQueryKeys.readCount(chatId, messageId),
		queryFn: () => fetchMessageReadCount(chatId, messageId),
		staleTime: 10_000,
		retry: false,
	});

	const hasReads = count > 0;

	const { data: recipients = [], isFetching: recipientsLoading } = useMessageReadListQuery(chatId, messageId, {
		enabled: panelOpen && hasReads && !pending,
	});

	useEffect(() => {
		if (!panelOpen) return;
		const onPointerDown = (e: MouseEvent) => {
			if (wrapRef.current?.contains(e.target as Node)) return;
			setPanelOpen(false);
		};
		document.addEventListener('mousedown', onPointerDown);
		return () => document.removeEventListener('mousedown', onPointerDown);
	}, [panelOpen]);

	if (isError) return null;

	const ticks = (
		<span
			className={`inline-flex shrink-0 items-center leading-none ${pending ? 'text-white/45' : hasReads ? 'text-sky-200' : 'text-white/70'}`}
			aria-hidden
		>
			{hasReads && !pending ? (
				<ReadIcon className="h-[11px] w-[17px]" />
			) : (
				<CheckSingleIcon className="h-[10px] w-[14px]" />
			)}
		</span>
	);

	if (!hasReads || pending) {
		return (
			<span title={hasReads ? t('message.readTicksRead') : t('message.readTicksSent')} aria-hidden>
				{ticks}
			</span>
		);
	}

	return (
		<span ref={wrapRef} className="relative inline-flex shrink-0 items-center">
			<button
				type="button"
				onClick={(e) => {
					e.stopPropagation();
					setPanelOpen((v) => !v);
				}}
				className="inline-flex cursor-pointer rounded p-0.5 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
				aria-expanded={panelOpen}
				aria-label={t('message.readRecipientsHint')}
				title={t('message.readRecipientsHint')}
			>
				<span title={t('message.readTicksRead')} aria-hidden>
					{ticks}
				</span>
			</button>
			{panelOpen ? (
				<div
					className="absolute bottom-[calc(100%+6px)] right-0 z-50 min-w-[11rem] max-w-[min(18rem,calc(100vw-2rem))] rounded-lg border border-white/15 bg-slate-900/98 px-2 py-1.5 text-left shadow-xl backdrop-blur-sm dark:border-slate-600 dark:bg-slate-950"
					role="dialog"
					aria-label={t('message.readRecipientsTitle')}
				>
					<div className="mb-1 border-b border-white/10 pb-1 text-[10px] font-semibold uppercase tracking-wide text-white/70 dark:border-slate-600 dark:text-slate-400">
						{t('message.readRecipientsTitle')}
					</div>
					{recipientsLoading ? (
						<div className="py-1 text-[11px] text-white/60">{t('common.loading')}</div>
					) : recipients.length === 0 ? (
						<div className="py-1 text-[11px] text-white/60">{t('message.readRecipientsEmpty')}</div>
					) : (
						<ul className="max-h-40 space-y-1 overflow-y-auto text-[11px] text-white/95">
							{recipients.map((r, idx) => {
								const name = `${r.name} ${r.surname}`.trim() || '—';
								const ts = r.timeStamp ? formatMessengerTime(r.timeStamp) : '';
								return (
									<li
										key={`${r.timeStamp}-${idx}`}
										className="flex justify-between gap-2 border-b border-white/5 pb-1 last:border-0 dark:border-slate-700"
									>
										<span className="min-w-0 truncate">{name}</span>
										{ts ? <span className="shrink-0 tabular-nums text-white/55">{ts}</span> : null}
									</li>
								);
							})}
						</ul>
					)}
				</div>
			) : null}
		</span>
	);
}
