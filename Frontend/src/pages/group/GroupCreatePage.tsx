import { useTranslation } from 'react-i18next';
import { Sidebar } from '@/widgets/sidebar/ui/Sidebar';
import { CreateGroupForm } from '@/features/group-create/ui/CreateGroupForm';

export function GroupCreatePage() {
	const { t } = useTranslation();

	return (
		<div className="flex h-screen">
			<div className="w-[350px] border-r border-slate-200/70">
				<Sidebar />
			</div>

			<div className="min-w-0 flex-1 overflow-y-auto bg-gradient-to-br from-slate-50 via-[#eef2f6] to-[#e2e8f0] px-4 py-8">
				<div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
					<div className="px-1">
						<h1 className="text-2xl font-bold tracking-tight text-slate-900">{t('groupCreate.title')}</h1>
						<p className="mt-1 text-sm text-[#707579]">{t('groupChat.headerSubtitle')}</p>
					</div>
					<CreateGroupForm />
				</div>
			</div>
		</div>
	);
}
