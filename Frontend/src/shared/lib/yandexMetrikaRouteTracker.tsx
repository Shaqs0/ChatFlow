import { useEffect, useRef } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { getYandexMetrikaCounterId, yandexMetrikaHit } from '@/shared/lib/yandexMetrika';

export function YandexMetrikaRouteTracker() {
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const search = useRouterState({ select: (s) => s.location.search });
	const skipFirstHit = useRef(true);

	useEffect(() => {
		if (!getYandexMetrikaCounterId()) return;
		const url = typeof window !== 'undefined' ? window.location.href : '';
		if (!url) return;
		if (skipFirstHit.current) {
			skipFirstHit.current = false;
			return;
		}
		yandexMetrikaHit(url);
	}, [pathname, search]);

	return null;
}
