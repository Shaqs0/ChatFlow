import { useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { fetchFavoritesChatId } from '@/features/favorites/api/favoritesApi';
import { ROUTES } from '@/shared/config/routes';
import { Sidebar } from '@/widgets/sidebar/ui/sidebar';
import { MobileBackToChatsHeader } from '@/widgets/sidebar/ui/mobileBackToChatsHeader';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { Link } from '@tanstack/react-router';

export function FavoritesPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	const { data: chatId, isPending, isError, isSuccess } = useQuery({
		queryKey: ['chats', 'favorites'],
		queryFn: fetchFavoritesChatId,
		retry: 1,
	});

	useEffect(() => {
		if (!isSuccess || !chatId) return;
		void queryClient.invalidateQueries({ queryKey: chatQueryKeys.list() });
		void navigate({
			to: ROUTES.chats,
			search: { chatId },
			replace: true,
		});
	}, [isSuccess, chatId, navigate, queryClient]);

	return (
		<div className="flex h-[100dvh] min-h-0 w-full max-w-full flex-col overflow-hidden bg-white dark:bg-slate-950 md:flex-row">
			<div className="hidden h-full min-h-0 w-full shrink-0 overflow-hidden border-slate-200/70 dark:border-slate-700/50 md:flex md:w-[350px] md:shrink-0 md:border-r">
				<Sidebar />
			</div>

			<div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
				<MobileBackToChatsHeader title={t('sidebar.menu.favorites')} />
				<div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-4 bg-gradient-to-br from-slate-50 via-[#eef2f6] to-[#e2e8f0] dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
					{isPending && (
						<>
							<div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 border-t-sky-600 dark:border-slate-600 dark:border-t-sky-400" />
							<p className="text-center text-sm text-slate-600 dark:text-slate-400">{t('favorites.loading')}</p>
						</>
					)}

					{isError && (
						<div className="flex max-w-md flex-col items-center gap-3 text-center">
							<p className="text-sm text-red-600 dark:text-red-400">{t('favorites.error')}</p>
							<Link
								to={ROUTES.chats}
								className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-700"
							>
								{t('favorites.backToChats')}
							</Link>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
