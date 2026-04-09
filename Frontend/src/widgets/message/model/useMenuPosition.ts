import { useState, useLayoutEffect, type RefObject } from 'react';

type Position = { x: number; y: number };

export function useMenuPosition(
	anchorPosition: Position,
	isOpen: boolean,
	menuRef: RefObject<HTMLElement | null>,
): Position {
	const [menuPosition, setMenuPosition] = useState<Position>(anchorPosition);

	useLayoutEffect(() => {
		if (isOpen) {
			setMenuPosition(anchorPosition);
		}
	}, [isOpen, anchorPosition.x, anchorPosition.y]);

	useLayoutEffect(() => {
		if (!isOpen || !menuRef.current) return;

		const menuRect = menuRef.current.getBoundingClientRect();
		const viewportWidth = window.innerWidth;
		const viewportHeight = window.innerHeight;
		const margin = 10;

		let nextX = anchorPosition.x;
		let nextY = anchorPosition.y;

		if (menuRect.right > viewportWidth - margin) nextX = Math.max(margin, viewportWidth - menuRect.width - margin);
		if (menuRect.left < margin) nextX = margin;
		if (menuRect.bottom > viewportHeight - margin) nextY = Math.max(margin, viewportHeight - menuRect.height - margin);
		if (menuRect.top < margin) nextY = margin;

		setMenuPosition((prev) => {
			if (prev.x === nextX && prev.y === nextY) return prev;
			return { x: nextX, y: nextY };
		});
	}, [isOpen, anchorPosition.x, anchorPosition.y, menuRef]);

	return menuPosition;
}
