import { motion } from 'framer-motion';
import { Link } from '@tanstack/react-router';
import { DialogCard } from '../../../entities/dialog/DialogCard';

type PrivateChat = { chatId: string; targetPersonId: string };
type GroupChat = { chatId: string; title: string; imageUrl?: string };
type Chat = PrivateChat | GroupChat;

interface AnimatedChatItemProps {
  chat: Chat;
  index: number;
  onContextMenu: (e: React.MouseEvent, chatId: string) => void;
}

function isGroupChat(chat: Chat): chat is GroupChat {
	return 'title' in chat;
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
			whileHover={{ 
				scale: 1.02,
				transition: { duration: 0.2 }
			}}
			onContextMenu={(e) => onContextMenu(e, chat.chatId)}
			className="relative"
		>
			<Link
				to="/"
				search={{ chatId: chat.chatId }}
				className="mx-1 flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-gray-100"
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
						<DialogCard personId={chat.targetPersonId} />
					</motion.div>
				)}
			</Link>
		</motion.div>
	);
}
