import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchInvitePreview, joinChatByInviteCode } from '@/entities/api/inviteLinkApi';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button/button';

type Props = {
	inviteCode: string;
};

export function JoinInvitePage({ inviteCode }: Props) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [joining, setJoining] = useState(false);

	const previewQuery = useQuery({
		queryKey: ['invites', 'preview', inviteCode],
		queryFn: () => fetchInvitePreview(inviteCode),
	});

	useEffect(() => {
		if (previewQuery.isError) {
			toast.error(t('joinInvite.loadError'));
		}
	}, [previewQuery.isError, t]);

	const onJoin = async () => {
		setJoining(true);
		try {
			await joinChatByInviteCode(inviteCode);
			await queryClient.invalidateQueries({ queryKey: chatQueryKeys.list() });
			toast.success(t('joinInvite.joinedToast'));
			navigate({ to: ROUTES.chats });
		} catch {
			toast.error(t('joinInvite.joinError'));
		} finally {
			setJoining(false);
		}
	};

	const data = previewQuery.data;

	return (
		<div className="flex min-h-[100dvh] flex-col items-center justify-center bg-slate-50 px-4 py-8 dark:bg-slate-950">
			<div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg dark:border-slate-600 dark:bg-slate-900">
				<h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{t('joinInvite.title')}</h1>
				{previewQuery.isPending && (
					<p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{t('common.loading')}</p>
				)}
				{data && (
					<div className="mt-4 space-y-2">
						<p className="text-xl font-bold text-slate-900 dark:text-slate-100">{data.title}</p>
						{data.description ? (
							<p className="text-sm text-slate-600 dark:text-slate-300">{data.description}</p>
						) : null}
						<p className="text-sm text-slate-500 dark:text-slate-400">
							{t('joinInvite.members', { count: data.personCount })}
						</p>
					</div>
				)}
				<div className="mt-6 flex flex-wrap gap-2">
					<Button type="button" onClick={() => navigate({ to: ROUTES.chats })} variant="secondary" size="md">
						{t('joinInvite.openChats')}
					</Button>
					<Button type="button" size="md" isLoading={joining} onClick={() => void onJoin()}>
						{t('joinInvite.join')}
					</Button>
				</div>
			</div>
		</div>
	);
}
