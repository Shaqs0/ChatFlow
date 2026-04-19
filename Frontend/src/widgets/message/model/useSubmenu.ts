import { useState, useRef, useEffect } from 'react';

type SubmenuState = {
	type: 'pin' | 'unpin';
	top: number;
	side: 'left' | 'right';
} | null;

export function useSubmenu() {
	const closeTimeoutRef = useRef<number | null>(null);
	const [submenu, setSubmenu] = useState<SubmenuState>(null);

	useEffect(() => {
		return () => {
			if (closeTimeoutRef.current !== null) {
				window.clearTimeout(closeTimeoutRef.current);
			}
		};
	}, []);

	const openSubmenu = (
		type: 'pin' | 'unpin',
		triggerEl: HTMLElement,
		menuEl: HTMLElement | null,
	) => {
		if (closeTimeoutRef.current !== null) {
			window.clearTimeout(closeTimeoutRef.current);
			closeTimeoutRef.current = null;
		}

		if (!menuEl) {
			setSubmenu({ type, top: 8, side: 'right' });
			return;
		}

		const menuRect = menuEl.getBoundingClientRect();
		const triggerRect = triggerEl.getBoundingClientRect();
		const submenuHeight = 94;
		const submenuWidth = 176;
		const margin = 10;

		const availableRight = window.innerWidth - menuRect.right - margin;
		const availableLeft = menuRect.left - margin;

		let side: 'left' | 'right' = 'right';
		if (availableRight >= submenuWidth) side = 'right';
		else if (availableLeft >= submenuWidth) side = 'left';
		else side = availableRight >= availableLeft ? 'right' : 'left';

		let top = triggerRect.top - menuRect.top;
		const maxGlobalTop = window.innerHeight - submenuHeight - margin;
		const currentGlobalTop = menuRect.top + top;
		if (currentGlobalTop > maxGlobalTop) top -= currentGlobalTop - maxGlobalTop;
		if (top < 6) top = 6;

		setSubmenu({ type, top, side });
	};

	const scheduleClose = () => {
		if (closeTimeoutRef.current !== null) window.clearTimeout(closeTimeoutRef.current);
		closeTimeoutRef.current = window.setTimeout(() => {
			setSubmenu(null);
			closeTimeoutRef.current = null;
		}, 280);
	};

	const cancelClose = () => {
		if (closeTimeoutRef.current !== null) {
			window.clearTimeout(closeTimeoutRef.current);
			closeTimeoutRef.current = null;
		}
	};

	const reset = () => setSubmenu(null);

	return { submenu, openSubmenu, scheduleClose, cancelClose, reset };
}
