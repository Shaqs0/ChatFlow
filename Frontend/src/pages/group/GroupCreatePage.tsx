import { useTranslation } from 'react-i18next';
import { Sidebar } from '@/widgets/sidebar/ui/Sidebar';
import { MobileBackToChatsHeader } from '@/widgets/sidebar/ui/MobileBackToChatsHeader';
import { CreateGroupForm } from '@/features/group-create/ui/CreateGroupForm';

export function GroupCreatePage() {
	const { t } = useTranslation();

	return (
		<div className="flex h-[100dvh] min-h-0 w-full max-w-full flex-col overflow-hidden bg-white dark:bg-slate-950 md:flex-row">
			<div className="hidden h-full min-h-0 w-full shrink-0 overflow-hidden border-slate-200/70 dark:border-slate-700/50 md:flex md:w-[350px] md:shrink-0 md:border-r">
				<Sidebar />
			</div>

			<div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
				<MobileBackToChatsHeader title={t('groupCreate.title')} />
				<div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-gradient-to-br from-slate-50 via-[#eef2f6] to-[#e2e8f0] px-3 py-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 sm:px-4 sm:py-8">
					<div className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-4 sm:gap-6">
						<div className="hidden px-0.5 sm:px-1 md:block">
							<h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
								{t('groupCreate.title')}
							</h1>
							<p className="mt-1 text-sm text-[#707579] dark:text-slate-400">{t('groupChat.headerSubtitle')}</p>
						</div>
						<CreateGroupForm />
					</div>
				</div>
			</div>
		</div>
	);
}
