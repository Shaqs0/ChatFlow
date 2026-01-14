import { useUnit } from 'effector-react';
import { $chats, chatsRefreshed, $chatsLoading } from '@/entities/chat/model/store';
import { useEffect, useState  } from 'react';
import { ChatContextMenu } from '@/features/chat/ui/ChatContextMenu';
import { motion, AnimatePresence } from 'framer-motion';
import { ChatSkeletonList } from '@/shared/ui/ChatSkeleton/ChatSkeleton';
import { AnimatedChatsList } from '@/features/sidebar/ui/AnimatedChatsList';
import { EmptyChatsState } from '@/features/sidebar/ui/EmptyChatsState';

export function ChatsList() {
	const [chats, loading] = useUnit([$chats, $chatsLoading]);
	const [contextMenu, setContextMenu] = useState<{
		chatId: string;
		position: { x: number; y: number };
	} | null>(null);

	const [showContent, setShowContent] = useState(false);
	const [isFirstLoad, setIsFirstLoad] = useState(true);

	useEffect(() => {
		chatsRefreshed();
	}, []);

	useEffect(() => {
		if (!loading && chats.length > 0) {
			const timer = setTimeout(() => {
				setShowContent(true);
				setIsFirstLoad(false);
			}, 200);

			return () => clearTimeout(timer);
		} else if (!loading && chats.length === 0) {
			setShowContent(true);
			setIsFirstLoad(false);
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
		const handleClickOutside = () => {
			if (contextMenu) {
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
