import { memo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { DialogCard } from '../../../entities/dialog/DialogCard';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';

type PrivateChat = { chatId: string; targetPersonId: string };
type GroupChat = { chatId: string; title: string; imageUrl?: string };
type Chat = PrivateChat | GroupChat;

interface AnimatedChatsListProps {
	chats: Chat[];
	onContextMenu: (e: React.MouseEvent<HTMLDivElement | HTMLAnchorElement>, chatId: string) => void;
}

function isGroupChat(chat: Chat): chat is GroupChat {
	return 'title' in chat;
}

const ChatItem = memo(function ChatItem({
	chat,
	index,
	onContextMenu,
}: {
	chat: Chat;
	index: number;
	onContextMenu: AnimatedChatsListProps['onContextMenu'];
}) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const search = useRouterState({ select: (state) => state.location.search });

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
			whileHover={isGroupChat(chat) ? {
				scale: 1.01,
				transition: { duration: 0.2 },
			} : undefined}
			onContextMenu={(e) => onContextMenu(e, chat.chatId)}
			className={`relative ${isGroupChat(chat) ? '' : 'w-full'}`}
		>
			<Link
				to="/"
				search={{ chatId: chat.chatId }}
				onClick={handleClick}
				aria-label={isGroupChat(chat) ? chat.title : t('chat.withUser', { userId: chat.targetPersonId })}
				className={`group relative flex items-center transition-all duration-200 ${isGroupChat(chat)
						? 'rounded-lg p-2 hover:bg-gray-100/80'
						: 'h-[70px] w-[calc(100%-8px)] rounded-xl bg-white shadow-sm hover:scale-[1.01] hover:bg-white hover:shadow-md'
					}`}
			>
				{isGroupChat(chat) ? (
					<>
						{chat.imageUrl ? (
							<motion.img
								layout
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								transition={{ delay: index * 0.05 + 0.1, duration: 0.3 }}
								src={chat.imageUrl}
								alt={chat.title}
								className="h-8 w-8 rounded-full object-cover"
							/>
						) : (
							<motion.div
								layout
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								transition={{ delay: index * 0.05 + 0.1, duration: 0.3 }}
								className="h-8 w-8 rounded-full bg-gray-300"
							/>
						)}
						<motion.span
							layout
							initial={{ opacity: 0, x: -10 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ delay: index * 0.05 + 0.15, duration: 0.3 }}
							className="font-medium"
						>
							{chat.title}
						</motion.span>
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

