import type { ReactNode } from 'react';
import type { TFunction } from 'i18next';
import type { SessionInfo } from '@/features/settings/api/settingsApi';
import { SessionDetails } from '@/features/settings/ui/sessionDetails';
import type { ConfirmState } from './types';

export type GetConfirmMetaOptions = {
	formatDate?: (value: string) => string;
	sessions?: SessionInfo[];
};

export function getConfirmMeta(
	confirmState: ConfirmState,
	t: TFunction,
	options?: GetConfirmMetaOptions,
): { title: string; description?: ReactNode } {
	const { formatDate, sessions = [] } = options ?? {};

	if (!confirmState) {
		return { title: '', description: undefined };
	}

	switch (confirmState.type) {
	case 'logout':
		return {
			title: t('settings.confirm.logoutTitle'),
			description: t('settings.confirm.logoutText'),
		};
	case 'deleteAllOtherSessions': {
		const sorted = [...sessions].sort((a, b) => Number(b.isYou) - Number(a.isYou));
		return {
			title: t('settings.confirm.deleteAllOtherSessionsTitle'),
			description: (
				<div className="space-y-3 text-left">
					<p className="text-slate-600 dark:text-slate-400">
						{t('settings.confirm.deleteAllOtherSessionsText')}
					</p>
					<div>
						<p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
							{t('settings.confirm.activeSessionsHeading')}
						</p>
						{sorted.length === 0 ? (
							<p className="text-sm text-amber-700 dark:text-amber-400">
								{t('settings.confirm.noSessionsLoaded')}
							</p>
						) : (
							<ul className="max-h-[min(14rem,45vh)] space-y-2 overflow-y-auto pr-0.5">
								{sorted.map((s) => (
									<li
										key={s.sessionId}
										className="rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 text-xs dark:border-slate-600/60 dark:bg-slate-800/50"
									>
										<div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
											<div className="min-w-0 flex-1">
												<SessionDetails session={s} formatDate={formatDate} compact />
											</div>
											<span
												className={
													s.isYou
														? 'shrink-0 self-start rounded-full bg-brand-primary/10 px-2 py-0.5 text-[11px] font-semibold text-brand-primary'
														: 'shrink-0 self-start rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300'
												}
											>
												{s.isYou
													? t('settings.confirm.sessionKeepsCurrent')
													: t('settings.confirm.sessionWillBeClosed')}
											</span>
										</div>
									</li>
								))}
							</ul>
						)}
					</div>
				</div>
			),
		};
	}
	case 'deleteSession': {
		const s = sessions.find((x) => x.sessionId === confirmState.sessionId);
		const detail = s ? (
			<div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-600/60 dark:bg-slate-800/50">
				<SessionDetails session={s} formatDate={formatDate} compact />
			</div>
		) : null;
		return {
			title: t('settings.confirm.deleteSessionTitle'),
			description: (
				<div>
					<p className="text-slate-600 dark:text-slate-400">
						{t('settings.confirm.deleteSessionText')}
					</p>
					{detail}
				</div>
			),
		};
	}
	case 'deleteImage':
		return {
			title: t('settings.confirm.deleteImageTitle'),
			description: t('settings.confirm.deleteImageText'),
		};
	default:
		return { title: '', description: undefined };
	}
}
