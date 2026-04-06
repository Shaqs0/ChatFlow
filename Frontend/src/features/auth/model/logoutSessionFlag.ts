const KEY = 'chatflow.postLogout';

export function markLoggedOut(): void {
	if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(KEY, '1');
}

export function clearLoggedOutMark(): void {
	if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(KEY);
}

export function hasLoggedOutMark(): boolean {
	if (typeof sessionStorage === 'undefined') return false;
	return sessionStorage.getItem(KEY) === '1';
}
