import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { Link } from '@tanstack/react-router';
import { ROUTES } from '@/shared/config/routes';
import { logoutUser } from '@/features/auth/model/logoutUser';
import { AccountSection, LanguageSection, LogoutSection, SessionsSection, getConfirmMeta, type ConfirmState, useSessionsData, useSettingsMutations } from '@/features/settings';
import { SupportTicketSection } from '@/features/support/ui/supportTicketSection';
import { ConfirmDialog } from '@/shared/ui/confirmDialog/confirmDialog';
import { Sidebar } from '@/widgets/sidebar/ui/sidebar';
import { MobileBackToChatsHeader } from '@/widgets/sidebar/ui/mobileBackToChatsHeader';
import { MESSENGER_TIMEZONE } from '@/shared/lib/messengerTime';

export function SettingsPage() {
	const { t, i18n } = useTranslation();
	const formatDate = useMemo(
		() => (value: string) => {
			const date = new Date(value);
			const loc = i18n.language === 'en' ? 'en-US' : 'ru-RU';
			return new Intl.DateTimeFormat(loc, {
				timeZone: MESSENGER_TIMEZONE,
				dateStyle: 'short',
				timeStyle: 'short',
			}).format(date);
		},
		[i18n.language]
	);
	const navigate = useNavigate();
	const [confirmState, setConfirmState] = useState<ConfirmState>(null);

	const { sessionsQuery } = useSessionsData();
	const {
		deleteOtherSessionsMutation,
		deleteSessionMutation,
	} = useSettingsMutations();

	const sessionsSorted = useMemo(() => {
		const list = sessionsQuery.data ?? [];
		return [...list].sort((a, b) => Number(b.isYou) - Number(a.isYou));
	}, [sessionsQuery.data]);

	const isLoading = sessionsQuery.isLoading;

	const showSuccess = (message: string) => toast.success(message);
	const showError = (message: string) => toast.error(message);

	const handleConfirmAction = async () => {
		if (!confirmState) return;

		try {
			switch (confirmState.type) {
			case 'logout':
				await logoutUser();
				navigate({ to: ROUTES.login });
				return;
			case 'deleteSession':
				await deleteSessionMutation.mutateAsync(confirmState.sessionId);
				showSuccess(t('settings.toasts.sessionDeleted'));
				break;
			case 'deleteAllOtherSessions':
				await deleteOtherSessionsMutation.mutateAsync();
				showSuccess(t('settings.toasts.otherSessionsDeleted'));
				break;
			}
		} catch {
			showError(t('settings.toasts.actionFailed'));
		} finally {
			setConfirmState(null);
		}
	};

	const { title: localizedConfirmTitle, description: localizedConfirmDescription } = getConfirmMeta(
		confirmState,
		t,
		{ formatDate, sessions: sessionsSorted },
	);

	const isActionPending = deleteOtherSessionsMutation.isPending || deleteSessionMutation.isPending;

	return (
		<div className="flex h-[100dvh] min-h-0 w-full max-w-full flex-col overflow-hidden md:flex-row">
			<div className="hidden h-full min-h-0 w-full shrink-0 overflow-hidden border-slate-200/70 dark:border-slate-700/50 md:flex md:w-[350px] md:shrink-0 md:border-r">
				<Sidebar />
			</div>

			<div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
				<MobileBackToChatsHeader />
				<div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-gradient-to-b from-slate-50 via-slate-100 to-slate-100 px-3 py-4 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 sm:px-4 sm:py-6">
					<div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
						<header className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-600/50 dark:bg-slate-900/70">
							<h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100 sm:text-xl">
								{t('settings.title')}
							</h1>
						</header>

						<LanguageSection />

						<AccountSection />

						<SupportTicketSection />

						<Link
							to={ROUTES.privacy}
							className="block rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-sky-300/50 hover:shadow-md dark:border-slate-600/50 dark:bg-slate-900/70 dark:hover:border-sky-500/30"
						>
							<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
								{t('settings.privacyCardTitle')}
							</h2>
							<p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
								{t('settings.privacyCardHint')}
							</p>
						</Link>

						<Link
							to={ROUTES.privacyPolicy}
							className="block rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-sky-300/50 hover:shadow-md dark:border-slate-600/50 dark:bg-slate-900/70 dark:hover:border-sky-500/30"
						>
							<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
								{t('legalPolicy.title')}
							</h2>
							<p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t('settings.legalDocHint')}</p>
						</Link>

						{isLoading ? (
							<p className="text-slate-500 dark:text-slate-400">{t('settings.loadingSettings')}</p>
						) : (
							<SessionsSection
								sessions={sessionsSorted}
								formatDate={formatDate}
								onDeleteAllOthers={() => setConfirmState({ type: 'deleteAllOtherSessions' })}
								onDeleteSession={(sessionId) => setConfirmState({ type: 'deleteSession', sessionId })}
							/>
						)}

						<LogoutSection onLogoutRequest={() => setConfirmState({ type: 'logout' })} />
					</div>
				</div>
			</div>

			<ConfirmDialog
				isOpen={Boolean(confirmState)}
				title={localizedConfirmTitle}
				description={localizedConfirmDescription}
				onCancel={() => setConfirmState(null)}
				onConfirm={handleConfirmAction}
				isLoading={isActionPending}
			/>
		</div>
	);
}
