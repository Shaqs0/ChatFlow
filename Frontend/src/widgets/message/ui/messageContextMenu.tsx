import { useRef, useEffect, type MouseEvent, type RefObject } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button/button';
import { EditIcon, PinIcon, TrashIcon, UnpinIcon, CopyIcon } from '@/shared/ui/icons/actionIcons';
import { PinSubmenu } from '@/features/pinMessage/ui/pinSubmenu';
import { useMediaQuery } from '@/shared/lib/useMediaQuery';
import { useMenuPosition } from '../model/useMenuPosition';
import { useSubmenu } from '../model/useSubmenu';

type Props = {
	chatId: string;
	messageId: string;
	onEdit: () => void;
	onDelete: () => void;
	onReply?: () => void;
	onForward?: () => void;
	onCopy?: () => void;
	onReport?: () => void;
	showForward?: boolean;
	onClose: () => void;
	isOpen: boolean;
	isMine: boolean;
	anchorPosition: { x: number; y: number };
	containerRef?: RefObject<HTMLElement | null>;
};

export function MessageContextMenu({
	chatId,
	messageId,
	onEdit,
	onDelete,
	onReply,
	onForward,
	onCopy,
	onReport,
	showForward = false,
	onClose,
	isOpen,
	isMine,
	anchorPosition,
	containerRef,
}: Props) {
	const { t } = useTranslation();
	const menuRef = useRef<HTMLDivElement>(null);
	const menuPosition = useMenuPosition(anchorPosition, isOpen, menuRef);
	const { submenu, openSubmenu, scheduleClose, cancelClose, reset } = useSubmenu();
	const prefersHover = useMediaQuery('(hover: hover)');
	const hoverHandlers = prefersHover
		? { onMouseEnter: cancelClose, onMouseLeave: scheduleClose }
		: {};

	useEffect(() => {
		if (isOpen) reset();
	}, [isOpen]);

	useEffect(() => {
		const handleOutside = (e: PointerEvent) => {
			const target = e.target as Node;
			const isInsideMenu = Boolean(menuRef.current?.contains(target));
			const isInsideContainer = Boolean(containerRef?.current?.contains(target));
			if (!isInsideMenu && !isInsideContainer) onClose();
		};
		document.addEventListener('pointerdown', handleOutside, true);
		return () => document.removeEventListener('pointerdown', handleOutside, true);
	}, [onClose, containerRef]);

	const handleEdit = () => { onEdit(); onClose(); };
	const handleDelete = () => { onDelete(); onClose(); };
	const handleReply = () => {
		onReply?.();
		onClose();
	};
	const handleForward = () => {
		onForward?.();
		onClose();
	};
	const handleReport = () => {
		onReport?.();
		onClose();
	};
	const handleCopy = () => {
		onCopy?.();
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
					className="pointer-events-auto relative min-w-[200px] touch-manipulation rounded-lg border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-sm dark:border-slate-600 dark:bg-slate-800 dark:shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
					data-message-context-menu="true"
					style={{ position: 'fixed', top: menuPosition.y, left: menuPosition.x, zIndex: 9999 }}
					onClick={(e) => e.stopPropagation()}
					{...hoverHandlers}
				>
					<div className="flex flex-col py-1.5">
						{onReply && (
							<Button
								onClick={handleReply}
								variant="ghost"
								className="min-h-[44px] w-full justify-start gap-3 rounded-md px-4 py-2.5 text-left text-sm text-gray-900 sm:min-h-0 dark:text-slate-100"
							>
								<span>{t('messageMenu.reply')}</span>
							</Button>
						)}
						{showForward && onForward && (
							<Button
								onClick={handleForward}
								variant="ghost"
								className="min-h-[44px] w-full justify-start gap-3 rounded-md px-4 py-2.5 text-left text-sm text-gray-900 sm:min-h-0 dark:text-slate-100"
							>
								<span>{t('messageMenu.forward')}</span>
							</Button>
						)}
						{onCopy && (
							<Button
								onClick={handleCopy}
								variant="ghost"
								className="min-h-[44px] w-full justify-start gap-3 rounded-md px-4 py-2.5 text-left text-sm text-gray-900 sm:min-h-0 dark:text-slate-100"
							>
								<CopyIcon className="h-4 w-4 shrink-0" />
								<span>{t('messageMenu.copy')}</span>
							</Button>
						)}
						{!isMine && onReport && (
							<Button
								onClick={handleReport}
								variant="ghost"
								className="min-h-[44px] w-full justify-start gap-3 rounded-md px-4 py-2.5 text-left text-sm text-rose-700 sm:min-h-0 dark:text-rose-300"
							>
								<span>{t('messageMenu.report')}</span>
							</Button>
						)}
						{(onReply || (showForward && onForward) || onCopy || (!isMine && onReport)) && (
							<div className="my-1 h-px bg-gray-100 dark:bg-slate-600" />
						)}
						<div
							{...(prefersHover
								? {
									onMouseEnter: (e: MouseEvent<HTMLDivElement>) =>
										openSubmenu('pin', e.currentTarget, menuRef.current),
									onMouseLeave: scheduleClose,
								}
								: {})}
						>
							<Button
								onClick={(e) => openSubmenu('pin', e.currentTarget, menuRef.current)}
								variant="ghost"
								className="min-h-[44px] w-full justify-between gap-3 rounded-md px-4 py-2.5 text-left text-sm text-gray-900 sm:min-h-0 dark:text-slate-100"
							>
								<span className="flex items-center gap-3">
									<PinIcon className="h-4 w-4" />
									<span>{t('messageMenu.pin')}</span>
								</span>
								<span className="text-xs text-gray-400 dark:text-slate-500">▸</span>
							</Button>
						</div>

						<div
							{...(prefersHover
								? {
									onMouseEnter: (e: MouseEvent<HTMLDivElement>) =>
										openSubmenu('unpin', e.currentTarget, menuRef.current),
									onMouseLeave: scheduleClose,
								}
								: {})}
						>
							<Button
								onClick={(e) => openSubmenu('unpin', e.currentTarget, menuRef.current)}
								variant="ghost"
								className="min-h-[44px] w-full justify-between gap-3 rounded-md px-4 py-2.5 text-left text-sm text-gray-900 sm:min-h-0 dark:text-slate-100"
							>
								<span className="flex items-center gap-3">
									<UnpinIcon className="h-4 w-4" />
									<span>{t('messageMenu.unpin')}</span>
								</span>
								<span className="text-xs text-gray-400 dark:text-slate-500">▸</span>
							</Button>
						</div>

						{submenu && (
							<>
								<div
									className="absolute z-10"
									{...(prefersHover ? { onMouseEnter: cancelClose } : {})}
									style={{
										top: submenu.top,
										height: 94,
										width: 12,
										left: submenu.side === 'right' ? '100%' : undefined,
										right: submenu.side === 'left' ? '100%' : undefined,
									}}
								/>
								<div
									className="absolute z-10 min-w-[176px] touch-manipulation rounded-lg border border-gray-100 bg-white py-1 shadow-[0_8px_24px_rgba(0,0,0,0.24)] dark:border-slate-600 dark:bg-slate-800"
									{...(prefersHover
										? { onMouseEnter: cancelClose, onMouseLeave: scheduleClose }
										: {})}
									style={{
										top: submenu.top,
										left: submenu.side === 'right' ? 'calc(100% + 8px)' : undefined,
										right: submenu.side === 'left' ? 'calc(100% + 8px)' : undefined,
									}}
								>
									<PinSubmenu
										chatId={chatId}
										messageId={messageId}
										type={submenu.type}
										onClose={onClose}
									/>
								</div>
							</>
						)}

						{isMine && (
							<>
								<div className="h-px bg-gray-100 dark:bg-slate-600" />
								<Button
									onClick={handleEdit}
									variant="ghost"
									className="min-h-[44px] w-full justify-start gap-3 rounded-md px-4 py-2.5 text-left text-sm text-gray-900 sm:min-h-0 dark:text-slate-100"
								>
									<EditIcon className="h-4 w-4" />
									<span>{t('messageMenu.edit')}</span>
								</Button>
								<div className="h-px bg-gray-100 dark:bg-slate-600" />
								<Button
									onClick={handleDelete}
									variant="ghostDanger"
									className="min-h-[44px] w-full justify-start gap-3 rounded-md px-4 py-2.5 text-left text-sm sm:min-h-0"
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
