import { memo, useCallback, useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import type { ChatInfo } from '@/features/chat/types/chat.types';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPresenceSubtitle, usePresenceQuery } from '@/entities/presence';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/shared/config/routes';
import { ChevronLeftIcon, MoreHorizontalIcon } from '@/shared/ui/icons/ActionIcons';

interface ChatHeaderProps {
	chatInfo: ChatInfo;
	onPersonClick: (personId: string) => void;
	onOpenGroupSettings?: () => void;
}

function getInitials(title: string): string {
	const parts = title.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return '?';
	if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
	return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

export const ChatHeader = memo<ChatHeaderProps>(
	({ chatInfo, onPersonClick, onOpenGroupSettings }) => {
		const { t, i18n } = useTranslation();
		const navigate = useNavigate();
		const handleBackToList = useCallback(() => {
			navigate({ to: ROUTES.chats, search: {} });
		}, [navigate]);

		const privatePersonId = chatInfo.type === 'private' ? chatInfo.personId : null;
		const person = usePerson(privatePersonId);
		const presenceQuery = usePresenceQuery(privatePersonId);
		const presenceSubtitle = useMemo(
			() => formatPresenceSubtitle(presenceQuery.data, t, i18n.language),
			[presenceQuery.data, t, i18n.language],
		);

		const handlePrivateHeaderClick = useCallback(() => {
			if (chatInfo.type === 'private') {
				onPersonClick(chatInfo.personId);
			}
		}, [chatInfo, onPersonClick]);

		if (chatInfo.type === 'group') {
			const displayTitle = chatInfo.title;
			return (
				<div className="flex-shrink-0 border-b border-slate-200/70 bg-white/90 p-2 pl-2 shadow-[inset_3px_0_0_0_#3390ec] backdrop-blur-md dark:border-slate-600/50 dark:bg-slate-900/90 sm:p-3.5 sm:pl-3">
					<div className="flex items-center justify-between gap-1 sm:gap-3">
						<div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
							<button
								type="button"
								onClick={handleBackToList}
								className="-ml-0.5 shrink-0 rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
								aria-label={t('chat.backToList')}
							>
								<ChevronLeftIcon className="h-6 w-6" />
							</button>
							{chatInfo.imageUrl ? (
								<img
									src={chatInfo.imageUrl}
									alt=""
									className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-[#3390ec]/25 shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
								/>
							) : (
								<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3390ec] to-[#2481df] text-sm font-bold text-white shadow-[0_2px_8px_rgba(51,144,236,0.35)] ring-2 ring-white">
									{getInitials(displayTitle)}
								</div>
							)}
							<div className="min-w-0">
								<h2 className="truncate text-[17px] font-bold leading-tight tracking-tight text-slate-900 dark:text-slate-100">
									{displayTitle}
								</h2>
								<p className="truncate text-[13px] text-[#707579] dark:text-slate-400">{t('groupChat.headerSubtitle')}</p>
							</div>
						</div>
						{onOpenGroupSettings && (
							<button
								type="button"
								onClick={onOpenGroupSettings}
								className="shrink-0 rounded-full p-2 text-slate-600 transition hover:bg-slate-100 active:scale-[0.97] dark:text-slate-300 dark:hover:bg-slate-800/90"
								aria-label={t('groupSettings.manageButton')}
								title={t('groupSettings.manageButton')}
							>
								<MoreHorizontalIcon className="h-6 w-6" aria-hidden />
							</button>
						)}
					</div>
				</div>
			);
		}

		const displayTitle = formatPersonName(person, chatInfo.title);

		return (
			<div className="flex-shrink-0 border-b border-slate-200/70 bg-white/85 p-2 backdrop-blur-sm dark:border-slate-600/50 dark:bg-slate-900/90 sm:p-4">
				<div className="flex cursor-pointer items-center gap-1.5 sm:gap-2" onClick={handlePrivateHeaderClick}>
					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation();
							handleBackToList();
						}}
						className="shrink-0 rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
						aria-label={t('chat.backToList')}
					>
						<ChevronLeftIcon className="h-6 w-6" />
					</button>
					{chatInfo.imageUrl ? (
						<img src={chatInfo.imageUrl} alt={displayTitle} className="h-10 w-10 rounded-full object-cover" />
					) : (
						<div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-primary/10 text-sm font-semibold text-brand-primary">
							{getInitials(displayTitle)}
						</div>
					)}
					<div className="min-w-0 flex-1">
						<h2 className="truncate text-lg font-semibold text-slate-900 dark:text-slate-100">{displayTitle}</h2>
						{presenceSubtitle ? (
							<p
								className={`truncate text-[13px] ${
									presenceQuery.data?.isOnline
										? 'font-medium text-emerald-600 dark:text-emerald-400'
										: 'text-[#707579] dark:text-slate-400'
								}`}
							>
								{presenceSubtitle}
							</p>
						) : null}
					</div>
				</div>
			</div>
		);
	}
);
