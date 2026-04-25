import type { SessionInfo } from '@/features/settings/api/settingsApi';
import { Button } from '@/shared/ui/Button/Button';
import { useTranslation } from 'react-i18next';

type SessionsSectionProps = {
	sessions: SessionInfo[];
	formatDate: (value: string) => string;
	onDeleteAllOthers: () => void;
	onDeleteSession: (sessionId: string) => void;
};

export function SessionsSection({
	sessions,
	formatDate,
	onDeleteAllOthers,
	onDeleteSession,
}: SessionsSectionProps) {
	const { t } = useTranslation();

	return (
		<div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-600/50 dark:bg-slate-900/70">
			<div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 sm:text-lg">{t('settings.sessions')}</h2>
				<Button size="sm" variant="ghostDanger" className="w-full shrink-0 sm:w-auto" onClick={onDeleteAllOthers}>
					{t('settings.closeOthers')}
				</Button>
			</div>

			<div className="space-y-2">
				{sessions.map((session) => (
					<div
						key={session.sessionId}
						className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-600/60 dark:bg-slate-800/40"
					>
						<div className="flex items-start justify-between gap-3">
							<div>
								<p className="font-medium text-slate-800 dark:text-slate-200">
									{session.device} · {session.browser}
								</p>
								<p className="text-xs text-slate-500 dark:text-slate-400">
									{session.os} · {session.country}, {session.city} · {session.ipAddress}
								</p>
								<p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
									{t('settings.createdAt')}: {formatDate(session.createAt)} · {t('settings.lastActivity')}: {formatDate(session.lastUsedAt)}
								</p>
							</div>
							{session.isYou ? (
								<span className="rounded-full bg-brand-primary/10 px-2 py-1 text-xs font-semibold text-brand-primary">
									{t('settings.thisIsYou')}
								</span>
							) : (
								<Button
									size="sm"
									variant="ghostDanger"
									onClick={() => onDeleteSession(session.sessionId)}
								>
									{t('settings.closeSession')}
								</Button>
							)}
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

