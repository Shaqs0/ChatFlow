import { useEffect, useState } from 'react';
import { ChatContextMenu } from '../../chat/ui/ChatContextMenu';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedChatsList } from './AnimatedChatsList';
import { EmptyChatsState } from './EmptyChatsState';
import { ChatSkeletonList } from '@/entities';
import { useChatsList } from '@/entities/chat/model/useChatsList';

export function ChatsList() {
	const { data: chats = [], isPending } = useChatsList();
	/** Только первый запрос без данных — без скелетона при фоновом refetch (отправка сообщения и т.д.) */
	const loading = isPending;
	const [contextMenu, setContextMenu] = useState<{
		chatId: string;
		position: { x: number; y: number };
	} | null>(null);

	const [showContent, setShowContent] = useState(false);

	useEffect(() => {
		if (!loading && chats.length > 0) {
			const timer = setTimeout(() => {
				setShowContent(true);
			}, 200);

			return () => clearTimeout(timer);
		} else if (!loading && chats.length === 0) {
			setShowContent(true);
		}
	}, [loading, chats.length]);

	const handleContextMenu = (e: React.MouseEvent, chatId: string) => {
		e.preventDefault();
		e.stopPropagation();

		setContextMenu({
			chatId,
			position: { x: e.clientX, y: e.clientY },
		});
	};

	const closeContextMenu = () => {
		setContextMenu(null);
	};

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (contextMenu) {
				const menuElement = document.querySelector('[data-chat-context-menu="true"]');
				if (menuElement?.contains(event.target as Node)) {
					return;
				}
				closeContextMenu();
			}
		};

		if (contextMenu) {
			document.addEventListener('click', handleClickOutside);
			return () => document.removeEventListener('click', handleClickOutside);
		}
	}, [contextMenu]);

	const skeletonCount = chats.length > 0 ? Math.min(chats.length, 8) : 6;

	return (
		<>
			<AnimatePresence mode="wait">
				{loading || !showContent ? (
					<motion.div
						key="loading"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2 }}
					>
						<ChatSkeletonList count={skeletonCount} />
					</motion.div>
				) : chats.length === 0 ? (
					<motion.div
						key="empty"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.3 }}
					>
						<EmptyChatsState />
					</motion.div>
				) : (
					<motion.div
						key="chats"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.3 }}
					>
						<AnimatedChatsList
							chats={chats}
							onContextMenu={handleContextMenu}
						/>
					</motion.div>
				)}
			</AnimatePresence>

			{contextMenu && (
				<ChatContextMenu
					chatId={contextMenu.chatId}
					isOpen={true}
					onClose={closeContextMenu}
					position={contextMenu.position}
				/>
			)}
		</>
	);
}
