import { useState } from 'react';
import type { AxiosError } from 'axios';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { joinPublicGroup } from '@/entities/group';
import { chatsRefreshed } from '@/entities/chat/model/store';
import { ROUTES } from '@/shared/config/routes';
import type { SearchGroup } from '@/features/search/model/search';

type Props = {
	group: SearchGroup;
	defaultTitle: string;
	onAfterAction: () => void;
};

function getErrorMessage(err: unknown): string | undefined {
	const ax = err as AxiosError<{ message?: string }>;
	return ax.response?.data?.message;
}

export function GroupSearchResultItem({ group, defaultTitle, onAfterAction }: Props) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [pending, setPending] = useState(false);

	const title = group.title?.trim() || defaultTitle;
	const count = group.membersCount;
	const showCount = typeof count === 'number' && count > 0;

	const handleClick = async () => {
		if (pending) return;
		setPending(true);
		try {
			await joinPublicGroup(group.groupId);
			toast.success(t('search.groupJoinSuccess'));
		} catch (err: unknown) {
			const msg = getErrorMessage(err);
			if (msg) {
				toast.error(msg);
			} else {
				toast.info(t('search.groupJoinNavigate'));
			}
		} finally {
			chatsRefreshed();
			navigate({ to: ROUTES.chats, search: { chatId: group.groupId } });
			onAfterAction();
			setPending(false);
		}
	};

	return (
		<button
			type="button"
			disabled={pending}
			onClick={handleClick}
			className="w-full rounded-xl border border-slate-200/90 bg-white/95 p-3 text-left shadow-sm ring-1 ring-slate-200/70 transition hover:border-brand-primary/35 hover:bg-white hover:shadow-md hover:ring-brand-primary/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary disabled:opacity-70 dark:border-slate-600/55 dark:bg-slate-800/85 dark:ring-slate-600/45 dark:hover:border-brand-primary/40 dark:hover:bg-slate-800 dark:hover:ring-brand-primary/30"
		>
			<div className="flex items-start justify-between gap-2">
				<div className="min-w-0 flex-1">
					<div className="truncate font-semibold text-slate-900 dark:text-slate-100">{title}</div>
					{showCount ? (
						<div className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{t('group.members', { count })}</div>
					) : (
						<div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('search.groupClickToJoin')}</div>
					)}
				</div>
				<span className="shrink-0 rounded-full bg-brand-primary/10 px-2 py-1 text-xs font-medium text-brand-primary dark:bg-brand-primary/20 dark:text-blue-300">
					{pending ? t('common.loading') : t('search.groupJoinCta')}
				</span>
			</div>
		</button>
	);
}
