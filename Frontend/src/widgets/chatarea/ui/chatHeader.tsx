import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'react-toastify';
import type { ChatInfo } from '@/features/chat/types/chat.types';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPresenceSubtitle, usePresenceQuery } from '@/entities/presence';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/shared/config/routes';
import { ChevronLeftIcon, MoreHorizontalIcon } from '@/shared/ui/icons/actionIcons';
import { SearchIcon } from '@/shared/assets';
import { ConfirmDialog } from '@/shared/ui/confirmDialog/confirmDialog';
import { convertToSecretFx } from '@/features/chat/model/convertToSecretFx';
import { useChatsList } from '@/entities/chat/model/useChatsList';
import type { ChatListItem } from '@/entities/chat/model/chatList.types';
import { isGroupChatListItem } from '@/entities/chat/model/chatList.types';
import type { ChatHeaderMessageSearchBindings } from '../model/useChatMessageSearch';
import { ChatHeaderMessageSearchRow } from './chatHeaderMessageSearchRow';

function findSecretPrivateChatIdForPerson(
	chats: ChatListItem[] | undefined,
	personId: string,
	excludeChatId: string,
): string | null {
	if (!chats?.length) return null;
	for (const c of chats) {
		if (isGroupChatListItem(c)) continue;
		if (c.targetPersonId !== personId) continue;
		if (!c.secret) continue;
		if (c.chatId === excludeChatId) continue;
		return c.chatId;
	}
	return null;
}

interface ChatHeaderProps {
	chatInfo: ChatInfo;
	onPersonClick: (personId: string) => void;
	onOpenGroupSettings?: () => void;
	messageSearch?: ChatHeaderMessageSearchBindings | null;
}

function getInitials(title: string): string {
	const parts = title.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return '?';
	if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
	return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

/** Иконка-замок для индикатора и пункта меню. Вне SVG-ассетов, чтобы не плодить файлы. */
function LockIcon({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className={className}
			aria-hidden
		>
			<rect x="4" y="11" width="16" height="9" rx="2" />
			<path d="M8 11V8a4 4 0 0 1 8 0v3" />
		</svg>
	);
}

export const ChatHeader = memo<ChatHeaderProps>(
	({ chatInfo, onPersonClick, onOpenGroupSettings, messageSearch }) => {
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

		// --- Конверсия в секретный чат: меню + подтверждение ---------------
		const [menuOpen, setMenuOpen] = useState(false);
		const [confirmOpen, setConfirmOpen] = useState(false);
		const [converting, setConverting] = useState(false);
		const menuRef = useRef<HTMLDivElement | null>(null);

		useEffect(() => {
			if (!menuOpen) return;
			let removeListener: (() => void) | undefined;
			const t = window.setTimeout(() => {
				const onPointerDown = (e: PointerEvent) => {
					if (menuRef.current?.contains(e.target as Node)) return;
					setMenuOpen(false);
				};
				document.addEventListener('pointerdown', onPointerDown, true);
				removeListener = () => document.removeEventListener('pointerdown', onPointerDown, true);
			}, 0);
			const onEsc = (e: KeyboardEvent) => {
				if (e.key === 'Escape') setMenuOpen(false);
			};
			document.addEventListener('keydown', onEsc);
			return () => {
				clearTimeout(t);
				removeListener?.();
				document.removeEventListener('keydown', onEsc);
			};
		}, [menuOpen]);

		const handleConvertClick = useCallback(() => {
			setMenuOpen(false);
			setConfirmOpen(true);
		}, []);

		const { data: chatsList } = useChatsList();
		const existingSecretChatId = useMemo(
			() =>
				chatInfo.type === 'private' && !chatInfo.secret && !chatInfo.isFavorites
					? findSecretPrivateChatIdForPerson(chatsList, chatInfo.personId, chatInfo.chatId)
					: null,
			[chatsList, chatInfo],
		);

		const handleSecretChatMenuAction = useCallback(() => {
			if (existingSecretChatId) {
				setMenuOpen(false);
				navigate({ to: ROUTES.chats, search: { chatId: existingSecretChatId } });
				return;
			}
			handleConvertClick();
		}, [existingSecretChatId, handleConvertClick, navigate]);

		const handleConvertCancel = useCallback(() => {
			if (converting) return;
			setConfirmOpen(false);
		}, [converting]);

		const handleConvertConfirm = useCallback(async () => {
			if (chatInfo.type !== 'private') return;
			setConverting(true);
			try {
				await convertToSecretFx({
					chatId: chatInfo.chatId,
					participantId: chatInfo.personId,
				});
				toast.success(t('chat.secret.convertedToast'));
				setConfirmOpen(false);
			} catch {
				toast.error(t('chat.secret.convertFailedToast'));
			} finally {
				setConverting(false);
			}
		}, [chatInfo, t]);

		if (chatInfo.type === 'group') {
			const displayTitle = chatInfo.title;
			const groupSubtitle = chatInfo.secret
				? t('chat.secret.groupSubtitle')
				: t('groupChat.headerSubtitle');
			return (
				<div className="flex-shrink-0 border-b border-slate-200/70 bg-white/90 p-2 pl-2 shadow-[inset_3px_0_0_0_#3390ec] backdrop-blur-md dark:border-slate-600/50 dark:bg-slate-950 sm:p-3.5 sm:pl-3">
					{messageSearch?.open ? (
						<ChatHeaderMessageSearchRow bindings={messageSearch} />
					) : (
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
									<h2 className="flex items-center gap-1.5 truncate text-[17px] font-bold leading-tight tracking-tight text-slate-900 dark:text-slate-100">
										{chatInfo.secret && <LockIcon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />}
										<span className="truncate">{displayTitle}</span>
									</h2>
									<p
										className={`truncate text-[13px] ${
											chatInfo.secret
												? 'font-medium text-emerald-600 dark:text-emerald-400'
												: 'text-[#707579] dark:text-slate-400'
										}`}
									>
										{groupSubtitle}
									</p>
								</div>
							</div>
							<div className="flex shrink-0 items-center gap-0.5">
								{messageSearch ? (
									<button
										type="button"
										onClick={() => messageSearch.setOpen(true)}
										className="rounded-full p-2 text-[#707579] transition hover:bg-slate-100 hover:text-[#3390ec] active:scale-[0.97] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-400"
										aria-label={t('chat.messageSearch.open')}
										title={t('chat.messageSearch.open')}
									>
										<SearchIcon className="h-[22px] w-[22px]" aria-hidden />
									</button>
								) : null}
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
					)}
				</div>
			);
		}

		const displayTitle = formatPersonName(person, chatInfo.title);
		const isFavoritesChat = Boolean(chatInfo.isFavorites);
		const showConvertOption = !chatInfo.secret && !isFavoritesChat;
		const subtitleNode = chatInfo.secret ? (
			<p className="truncate text-[13px] font-medium text-emerald-600 dark:text-emerald-400">
				{t('chat.secret.privateSubtitle')}
			</p>
		) : presenceSubtitle ? (
			<p
				className={`truncate text-[13px] ${
					presenceQuery.data?.isOnline
						? 'font-medium text-emerald-600 dark:text-emerald-400'
						: 'text-[#707579] dark:text-slate-400'
				}`}
			>
				{presenceSubtitle}
			</p>
		) : null;

		return (
			<>
				<div className="flex-shrink-0 border-b border-slate-200/70 bg-white/85 p-2 backdrop-blur-sm dark:border-slate-600/50 dark:bg-slate-950 sm:p-4">
					{messageSearch?.open ? (
						<ChatHeaderMessageSearchRow bindings={messageSearch} />
					) : (
						<div className="flex items-center gap-1.5 sm:gap-2">
							<button
								type="button"
								onClick={handleBackToList}
								className="shrink-0 rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
								aria-label={t('chat.backToList')}
							>
								<ChevronLeftIcon className="h-6 w-6" />
							</button>
							<div
								role="button"
								tabIndex={0}
								onClick={handlePrivateHeaderClick}
								onKeyDown={(e) => {
									if (e.key === 'Enter' || e.key === ' ') {
										e.preventDefault();
										handlePrivateHeaderClick();
									}
								}}
								className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 sm:gap-2"
							>
								{chatInfo.imageUrl ? (
									<img src={chatInfo.imageUrl} alt={displayTitle} className="h-10 w-10 rounded-full object-cover" />
								) : (
									<div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-primary/10 text-sm font-semibold text-brand-primary">
										{getInitials(displayTitle)}
									</div>
								)}
								<div className="min-w-0 flex-1">
									<h2 className="flex items-center gap-1.5 truncate text-lg font-semibold text-slate-900 dark:text-slate-100">
										{chatInfo.secret && <LockIcon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />}
										<span className="truncate">{displayTitle}</span>
									</h2>
									{subtitleNode}
								</div>
							</div>
							<div className="flex shrink-0 items-center gap-0.5">
								{messageSearch ? (
									<button
										type="button"
										onClick={() => messageSearch.setOpen(true)}
										className="rounded-full p-2 text-[#707579] transition hover:bg-slate-100 hover:text-[#3390ec] active:scale-[0.97] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-400"
										aria-label={t('chat.messageSearch.open')}
										title={t('chat.messageSearch.open')}
									>
										<SearchIcon className="h-[22px] w-[22px]" aria-hidden />
									</button>
								) : null}
								{!isFavoritesChat ? (
									<div ref={menuRef} className="relative shrink-0">
										<button
											type="button"
											onClick={(e) => {
												e.stopPropagation();
												setMenuOpen((v) => !v);
											}}
											className="rounded-full p-2 text-slate-600 transition hover:bg-slate-100 active:scale-[0.97] dark:text-slate-300 dark:hover:bg-slate-800/90"
											aria-label={t('chat.headerMenuLabel')}
											aria-haspopup="menu"
											aria-expanded={menuOpen}
											title={t('chat.headerMenuLabel')}
										>
											<MoreHorizontalIcon className="h-6 w-6" aria-hidden />
										</button>
										{menuOpen ? (
											<div className="absolute right-0 top-full z-[120] pt-1">
												<div
													role="menu"
													onPointerDown={(e) => e.stopPropagation()}
													className="flex min-w-[14rem] flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-lg dark:border-slate-700/60 dark:bg-slate-900"
												>
													{showConvertOption ? (
														<button
															type="button"
															role="menuitem"
															onClick={(e) => {
																e.stopPropagation();
																handleSecretChatMenuAction();
															}}
															className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm text-slate-800 transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none active:bg-slate-200/80 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus-visible:bg-slate-800 dark:active:bg-slate-800/80"
														>
															<LockIcon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
															<span className="min-w-0 flex-1 leading-snug">{t('chat.secret.convertMenuItem')}</span>
														</button>
													) : (
														<button
															type="button"
															role="menuitem"
															onClick={(e) => {
																e.stopPropagation();
																setMenuOpen(false);
															}}
															className="flex min-h-[48px] w-full cursor-pointer items-center px-4 py-3 text-left text-sm leading-snug text-slate-600 transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none dark:text-slate-300 dark:hover:bg-slate-800/60 dark:focus-visible:bg-slate-800/60"
														>
															{t('chat.secret.alreadySecretMenuHint')}
														</button>
													)}
												</div>
											</div>
										) : null}
									</div>
								) : null}
							</div>
						</div>
					)}
				</div>
				<ConfirmDialog
					isOpen={confirmOpen}
					title={t('chat.secret.confirmTitle')}
					description={t('chat.secret.confirmDescription')}
					confirmLabel={t('chat.secret.confirmAction')}
					cancelLabel={t('common.cancel')}
					isLoading={converting}
					onConfirm={() => {
						void handleConvertConfirm();
					}}
					onCancel={handleConvertCancel}
				/>
			</>
		);
	},
);
