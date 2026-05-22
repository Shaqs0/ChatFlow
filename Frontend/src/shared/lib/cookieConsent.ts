const STORAGE_KEY = 'chatflow_cookie_consent_v1';

export type CookieConsentValue = 'essential' | 'analytics';

export function getCookieConsent(): CookieConsentValue | null {
	if (typeof window === 'undefined') return null;
	const v = localStorage.getItem(STORAGE_KEY);
	if (v === 'essential' || v === 'analytics') return v;
	return null;
}

export function setCookieConsent(value: CookieConsentValue): void {
	if (typeof window === 'undefined') return;
	localStorage.setItem(STORAGE_KEY, value);
}

export function hasAnalyticsConsent(): boolean {
	return getCookieConsent() === 'analytics';
}
