import { useEffect, useRef } from 'react';

interface MessageContextMenuProps {
	x: number;
	y: number;
	onEdit: () => void;
	onDelete: () => void;
	onClose: () => void;
}

export function MessageContextMenu({ x, y, onEdit, onDelete, onClose }: MessageContextMenuProps) {
	const menuRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const handleClickOutside = (e: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
				onClose();
			}
		};
		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, [onClose]);

	return (
		<div
			ref={menuRef}
			style={{ top: y, left: x }}
			className="fixed z-50 w-40 rounded-lg border bg-white shadow-lg"
		>
			<button
				onClick={() => {
					onEdit();
					onClose();
				}}
				className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100"
			>
				Редактировать
			</button>
			<button
				onClick={() => {
					onDelete();
					onClose();
				}}
				className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-100"
			>
				Удалить
			</button>
		</div>
	);
}
