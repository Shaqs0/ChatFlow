import { motion } from 'framer-motion';
import { Link } from '@tanstack/react-router';
import { DialogCard } from '../../../entities/dialog/dialogCard';
import type { ChatListItem } from '@/entities/chat/model/chatList.types';
import { isGroupChatListItem } from '@/entities/chat/model/chatList.types';

interface AnimatedChatItemProps {
  chat: ChatListItem;
  index: number;
  onContextMenu: (e: React.MouseEvent, chatId: string) => void;
}

function isGroupChat(chat: ChatListItem): chat is Extract<ChatListItem, { title: string }> {
	return isGroupChatListItem(chat);
}

export function AnimatedChatItem({ chat, index, onContextMenu }: AnimatedChatItemProps) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 20, scale: 0.95 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			exit={{ opacity: 0, y: -20, scale: 0.95 }}
			transition={{ 
				delay: index * 0.08,
				duration: 0.4,
				ease: [0.25, 0.46, 0.45, 0.94] 
			}}
			whileHover={isGroupChat(chat) ? { 
				scale: 1.01,
				transition: { duration: 0.2 }
			} : undefined}
			onContextMenu={(e) => onContextMenu(e, chat.chatId)}
			className={`relative ${isGroupChat(chat) ? '' : 'w-full'}`}
		>
			<Link
				to="/"
				search={{ chatId: chat.chatId }}
				className={`group relative flex items-center transition-all duration-200 ${
					isGroupChat(chat) 
						? 'rounded-lg p-2 hover:bg-gray-100/80 dark:hover:bg-slate-800/80' 
						: 'w-full rounded-xl bg-white shadow-sm hover:scale-[1.01] hover:bg-white hover:shadow-md dark:bg-slate-800/60 dark:shadow-slate-900/20 dark:hover:bg-slate-800 dark:hover:shadow-lg'
				}`}
			>
				{isGroupChat(chat) ? (
					<>
						{chat.imageUrl ? (
							<motion.img
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								transition={{ delay: index * 0.08 + 0.2, duration: 0.3 }}
								src={chat.imageUrl}
								alt={chat.title}
								className="h-8 w-8 rounded-full object-cover"
							/>
						) : (
							<motion.div
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								transition={{ delay: index * 0.08 + 0.2, duration: 0.3 }}
								className="h-8 w-8 rounded-full bg-gray-300"
							/>
						)}
						<motion.span
							initial={{ opacity: 0, x: -10 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ delay: index * 0.08 + 0.3, duration: 0.3 }}
							className="font-medium"
						>
							{chat.title}
						</motion.span>
					</>
				) : (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ delay: index * 0.08 + 0.2, duration: 0.3 }}
					>
						<DialogCard chatId={chat.chatId} personId={chat.targetPersonId} />
					</motion.div>
				)}
			</Link>
		</motion.div>
	);
}
