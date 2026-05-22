import { useEffect } from 'react';

const META_NAME = 'robots';

export function AdminRouteSeoNoIndex() {
	useEffect(() => {
		const meta = document.createElement('meta');
		meta.setAttribute('name', META_NAME);
		meta.setAttribute('content', 'noindex, nofollow');
		meta.setAttribute('data-chatflow-admin', '1');
		document.head.appendChild(meta);
		return () => {
			meta.remove();
		};
	}, []);
	return null;
}
