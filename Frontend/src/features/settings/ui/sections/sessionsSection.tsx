import type { SessionInfo } from '@/features/settings/api/settingsApi';
import { SessionDetails } from '@/features/settings/ui/sessionDetails';
import { Button } from '@/shared/ui/button/button';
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
	const otherSessionsCount = sessions.filter((s) => !s.isYou).length;
	const canCloseOthers = otherSessionsCount > 0;

	return (
		<div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-600/50 dark:bg-slate-900/70">
			<div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 sm:text-lg">{t('settings.sessions')}</h2>
				<Button
					size="sm"
					variant="ghostDanger"
					className="w-full shrink-0 sm:w-auto"
					disabled={!canCloseOthers}
					title={!canCloseOthers ? t('settings.closeOthersDisabledHint') : undefined}
					onClick={onDeleteAllOthers}
				>
					{t('settings.closeOthers')}
				</Button>
			</div>

			<div className="space-y-3">
				{sessions.map((session) => (
					<div
						key={session.sessionId}
						className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-600/60 dark:bg-slate-800/40"
					>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
							<SessionDetails session={session} formatDate={formatDate} />
							<div className="flex shrink-0 justify-end sm:pt-0.5">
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
					</div>
				))}
			</div>
		</div>
	);
}

