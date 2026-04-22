import { memo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { DialogCard } from '../../../entities/dialog/DialogCard';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';
import type { ChatListItem } from '@/entities/chat/model/chatList.types';
import { isGroupChatListItem } from '@/entities/chat/model/chatList.types';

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
			layout
			initial={{ opacity: 0, y: 20, scale: 0.95 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			exit={{ opacity: 0, y: -20, scale: 0.95 }}
			transition={{
				delay: index * 0.05,
				duration: 0.4,
				ease: [0.25, 0.46, 0.45, 0.94],
			}}
			whileHover={isGroup ? undefined : { scale: 1.01, transition: { duration: 0.2 } }}
			onContextMenu={(e) => onContextMenu(e, chat.chatId)}
			className={`relative ${isGroup ? '' : 'w-full'}`}
		>
			<Link
				to="/"
				search={{ chatId: chat.chatId }}
				onClick={handleClick}
				aria-label={isGroup ? chat.title : t('chat.withUser', { userId: chat.targetPersonId })}
				className={`group relative flex items-center transition-all duration-200 ${
					isGroup
						? `min-h-[52px] gap-3 rounded-xl px-2 py-1.5 ${
								isActive
									? 'bg-[rgba(51,144,236,0.16)] ring-1 ring-[#3390ec]/25 shadow-[0_1px_3px_rgba(51,144,236,0.12)]'
									: 'hover:bg-white/80'
						  }`
						: 'h-[70px] w-[calc(100%-8px)] rounded-xl bg-white shadow-sm hover:scale-[1.01] hover:bg-white hover:shadow-md'
				}`}
			>
				{isGroup ? (
					<>
						{chat.imageUrl ? (
							<motion.img
								layout
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								transition={{ delay: index * 0.05 + 0.1, duration: 0.3 }}
								src={chat.imageUrl}
								alt=""
								className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-[#3390ec]/20"
							/>
						) : (
							<motion.div
								layout
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								transition={{ delay: index * 0.05 + 0.1, duration: 0.3 }}
								className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3390ec] to-[#2481df] text-xs font-bold text-white shadow-[0_2px_6px_rgba(51,144,236,0.35)] ring-2 ring-white"
							>
								{(chat.title?.trim().charAt(0) || '?').toUpperCase()}
							</motion.div>
						)}
						<motion.div
							layout
							initial={{ opacity: 0, x: -10 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ delay: index * 0.05 + 0.15, duration: 0.3 }}
							className="min-w-0 flex-1"
						>
							<span className="block truncate font-semibold text-slate-900">{chat.title}</span>
							<span className="block truncate text-xs text-[#707579]">{t('groupChat.listBadge')}</span>
						</motion.div>
					</>
				) : (
					<motion.div
						layout
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ delay: index * 0.05 + 0.1, duration: 0.3 }}
					>
						<DialogCard personId={chat.targetPersonId} />
					</motion.div>
				)}
			</Link>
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
			<AnimatePresence mode="popLayout">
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

