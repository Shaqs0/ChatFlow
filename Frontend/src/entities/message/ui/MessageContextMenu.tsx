import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUnit } from 'effector-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import { EditIcon, PinIcon, TrashIcon } from '@/shared/ui/icons/ActionIcons';
import {
	pinMessageForMeFx,
	unpinMessageForMeFx,
	pinMessageForAllFx,
	unpinMessageForAllFx,
} from '../../../features/pin-message/model/pinMessageFx';
import { $chatInfo } from '../../../features/chat/model/chatInfo';

type MessageContextMenuProps = {
	messageId: string;
	onEdit: () => void;
	onDelete: () => void;
	onClose: () => void;
	isOpen: boolean;
	isMine: boolean;
};

export function MessageContextMenu({
	messageId,
	onEdit,
	onDelete,
	onClose,
	isOpen,
	isMine,
}: MessageContextMenuProps) {
	const { t } = useTranslation();
	const chatInfo = useUnit($chatInfo);
	const chatId = chatInfo?.chatId;
	const [pinForMe, unpinForMe, pinForAll, unpinForAll] = useUnit([
		pinMessageForMeFx,
		unpinMessageForMeFx,
		pinMessageForAllFx,
		unpinMessageForAllFx,
	]);
	const menuRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const handleOutside = (e: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
				onClose();
			}
		};
		document.addEventListener('mousedown', handleOutside);
		return () => document.removeEventListener('mousedown', handleOutside);
	}, [onClose]);

	const handlePin = () => {
		if (!chatId) return;
		pinForMe({ chatId, messageId });
		onClose();
	};

	const handleUnpin = () => {
		if (!chatId) return;
		unpinForMe({ chatId, messageId });
		onClose();
	};

	const handlePinForAll = () => {
		if (!chatId) return;
		pinForAll({ chatId, messageId });
		onClose();
	};

	const handleUnpinForAll = () => {
		if (!chatId) return;
		unpinForAll({ chatId, messageId });
		onClose();
	};

	const handleEdit = () => {
		onEdit();
		onClose();
	};

	const handleDelete = () => {
		onDelete();
		onClose();
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<motion.div
					ref={menuRef}
					initial={{ opacity: 0, y: 8, scale: 0.95 }}
					animate={{ opacity: 1, y: 0, scale: 1 }}
					exit={{ opacity: 0, y: 8, scale: 0.95 }}
					transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
					className="pointer-events-auto relative min-w-[160px] rounded-lg bg-[white] shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-sm"
				>
					<div
						className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[white]"
					/>
					
					<div className="flex flex-col py-1.5">
						<Button
							onClick={handlePin}
							variant="ghost"
							className="justify-start gap-3 px-4 py-2.5 text-left text-sm text-black"
						>
							<PinIcon className="h-4 w-4" />
							<span>{t('messageMenu.pin')}</span>
						</Button>
						<Button
							onClick={handleUnpin}
							variant="ghost"
							className="justify-start gap-3 px-4 py-2.5 text-left text-sm text-black"
						>
							<span>{t('messageMenu.unpin')}</span>
						</Button>
						<Button
							onClick={handlePinForAll}
							variant="ghost"
							className="justify-start gap-3 px-4 py-2.5 text-left text-sm text-black"
						>
							<span>{t('messageMenu.pinForAll')}</span>
						</Button>
						<Button
							onClick={handleUnpinForAll}
							variant="ghost"
							className="justify-start gap-3 px-4 py-2.5 text-left text-sm text-black"
						>
							<span>{t('messageMenu.unpinForAll')}</span>
						</Button>

						{isMine && (
							<>
								<Button
									onClick={handleEdit}
									variant="ghost"
									className="justify-start gap-3 px-4 py-2.5 text-left text-sm text-black"
								>
									<EditIcon className="h-4 w-4" />
									<span>{t('messageMenu.edit')}</span>
								</Button>
								<div className="h-px bg-white/10" />
								<Button
									onClick={handleDelete}
									variant="ghostDanger"
									className="justify-start gap-3 px-4 py-2.5 text-left text-sm"
								>
									<TrashIcon className="h-4 w-4" />
									<span>{t('messageMenu.delete')}</span>
								</Button>
							</>
						)}
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
