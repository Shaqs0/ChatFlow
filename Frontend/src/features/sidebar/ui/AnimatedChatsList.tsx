import { memo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { DialogCard } from '../../../entities/dialog/DialogCard';
import { ChatListLastMessageLine } from '@/entities/dialog/ChatListLastMessageLine';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';
import type { ChatListItem } from '@/entities/chat/model/chatList.types';
import { isGroupChatListItem } from '@/entities/chat/model/chatList.types';
import { GroupChatUnreadBadge } from '@/features/chat-read/ui/GroupChatUnreadBadge';

interface AnimatedChatsListProps {
	chats: ChatListItem[];
	onContextMenu: (e: React.MouseEvent<HTMLDivElement | HTMLAnchorElement>, chatId: string) => void;
}

function isGroupChat(chat: ChatListItem): chat is Extract<ChatListItem, { title: string }> {
	return isGroupChatListItem(chat);
}

const ChatItem = memo(function ChatItem({
	chat,
	index,
	onContextMenu,
}: {
	chat: ChatListItem;
	index: number;
	onContextMenu: AnimatedChatsListProps['onContextMenu'];
}) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const search = useRouterState({ select: (state) => state.location.search });
	const activeChatId = getChatIdFromSearch(search);
	const isGroup = isGroupChat(chat);
	const isActive = activeChatId === chat.chatId;

	const handleClick = (e: React.MouseEvent) => {
		e.preventDefault();
		const currentChatId = getChatIdFromSearch(search);
		if (currentChatId !== chat.chatId) {
			navigate({ to: '/', search: { chatId: chat.chatId } });
		}
	};

	return (
		<motion.div
			initial={{ opacity: 0, y: 20, scale: 0.95 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			exit={{ opacity: 0, y: -20, scale: 0.95 }}
			transition={{
				delay: index * 0.05,
				duration: 0.4,
				ease: [0.25, 0.46, 0.45, 0.94],
			}}
			whileHover={{ scale: 1.01, transition: { duration: 0.2 } }}
			onContextMenu={(e) => onContextMenu(e, chat.chatId)}
			className="relative w-full"
		>
			<Link
				to="/"
				search={{ chatId: chat.chatId }}
				onClick={handleClick}
				aria-label={isGroup ? chat.title : t('chat.withUser', { userId: chat.targetPersonId })}
				className={`group relative flex h-[70px] w-full items-center overflow-hidden rounded-xl border border-transparent shadow-sm transition-all duration-200 ${
					isActive
						? 'border-[#3390ec]/30 bg-[#e3f0fc] ring-1 ring-[#3390ec]/25 shadow-md dark:border-sky-500/35 dark:bg-slate-800 dark:ring-sky-500/30'
						: 'bg-white hover:border-slate-200/80 hover:shadow-md dark:border-slate-700/40 dark:bg-slate-800/50 dark:shadow-slate-900/15 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:shadow-lg'
				} `}
			>
				{isGroup ? (
					<div className="flex w-full min-w-0 items-center gap-2.5 px-2.5 py-1.5">
						{chat.imageUrl ? (
							<motion.img
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								transition={{ delay: index * 0.05 + 0.1, duration: 0.3 }}
								src={chat.imageUrl}
								alt=""
								className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-slate-200/80 dark:ring-slate-600/80"
							/>
						) : (
							<motion.div
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								transition={{ delay: index * 0.05 + 0.1, duration: 0.3 }}
								className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3390ec] to-[#2481df] text-sm font-bold text-white shadow-[0_2px_8px_rgba(51,144,236,0.3)] ring-2 ring-white dark:ring-slate-700"
							>
								{(chat.title?.trim().charAt(0) || '?').toUpperCase()}
							</motion.div>
						)}
						<motion.div
							initial={{ opacity: 0, x: -6 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ delay: index * 0.05 + 0.12, duration: 0.3 }}
							className="flex min-w-0 flex-1 flex-col justify-center"
						>
							<span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
								{chat.title}
							</span>
							<ChatListLastMessageLine chatId={chat.chatId} isGroup />
						</motion.div>
					</div>
				) : (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ delay: index * 0.05 + 0.1, duration: 0.3 }}
					>
						<DialogCard chatId={chat.chatId} personId={chat.targetPersonId} />
					</motion.div>
				)}
				</Link>
				{isGroup ? <GroupChatUnreadBadge chatId={chat.chatId} /> : null}
			</motion.div>
	);
});


export const AnimatedChatsList = memo(function AnimatedChatsList({
	chats,
	onContextMenu,
}: AnimatedChatsListProps) {
	const [isVisible, setIsVisible] = useState(false);

	useEffect(() => {
		const timer = setTimeout(() => {
			setIsVisible(true);
		}, 100);
		return () => clearTimeout(timer);
	}, []);

	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ duration: 0.3 }}
			className="flex flex-col gap-1.5 px-1"
		>
			<AnimatePresence mode="sync">
				{isVisible &&
					chats.map((chat, index) => (
						<ChatItem
							key={chat.chatId}
							chat={chat}
							index={index}
							onContextMenu={onContextMenu}
						/>
					))}
			</AnimatePresence>
		</motion.div>
	);
});

