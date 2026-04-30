import { useState, useLayoutEffect, type RefObject } from 'react';

type Position = { x: number; y: number };

/**
 * Клампит fixed-позицию меню в вьюпорт. Использует offsetWidth/offsetHeight (без учёта scale из Framer Motion),
 * первый кадр — якорь из пропсов, затем уточнение в layout + rAF.
 */
export function useMenuPosition(
	anchorPosition: Position,
	isOpen: boolean,
	menuRef: RefObject<HTMLElement | null>,
): Position {
	const [adjusted, setAdjusted] = useState<Position | null>(null);

	useLayoutEffect(() => {
		if (!isOpen) {
			setAdjusted(null);
			return;
		}

		const el = menuRef.current;
		if (!el) return;

		const clamp = () => {
			const node = menuRef.current;
			if (!node) return;

			const margin = 8;
			const vw = window.innerWidth;
			const vh = window.innerHeight;
			const w = node.offsetWidth;
			const h = node.offsetHeight;

			let x = anchorPosition.x;
			let y = anchorPosition.y;

			if (w > 0 && h > 0) {
				if (x + w > vw - margin) x = Math.max(margin, vw - w - margin);
				if (x < margin) x = margin;
				if (y + h > vh - margin) y = Math.max(margin, vh - h - margin);
				if (y < margin) y = margin;
			}

			setAdjusted({ x, y });
		};

		clamp();
		const raf = requestAnimationFrame(clamp);
		return () => cancelAnimationFrame(raf);
	}, [isOpen, anchorPosition.x, anchorPosition.y, menuRef]);

	return isOpen ? (adjusted ?? anchorPosition) : anchorPosition;
}
