import { useEffect, useState } from 'react';

/**
 * Подписка на matchMedia (SSR: false до mount).
 */
export function useMediaQuery(query: string): boolean {
	const [matches, setMatches] = useState(() =>
		typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
	);

	useEffect(() => {
		const mq = window.matchMedia(query);
		setMatches(mq.matches);
		const onChange = () => setMatches(mq.matches);
		mq.addEventListener('change', onChange);
		return () => mq.removeEventListener('change', onChange);
	}, [query]);

	return matches;
}
