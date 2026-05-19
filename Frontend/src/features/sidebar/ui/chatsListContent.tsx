import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedChatItem } from './animatedChatItem';
import type { ChatListItem } from '@/entities/chat/model/chatList.types';

interface ChatsListContentProps {
	chats: ChatListItem[];
	onContextMenu: (e: React.MouseEvent, chatId: string) => void;
}

export const ChatsListContent = memo<ChatsListContentProps>(({ chats, onContextMenu }) => {
	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ duration: 0.3 }}
			className="flex flex-col"
		>
			<AnimatePresence mode="popLayout">
				{chats.map((chat, index) => (
					<AnimatedChatItem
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

