import { afterEach, describe, expect, it } from 'vitest';
import { getCookieConsent, setCookieConsent, hasAnalyticsConsent } from './cookieConsent';

const KEY = 'chatflow_cookie_consent_v1';

describe('cookieConsent', () => {
	afterEach(() => {
		localStorage.removeItem(KEY);
	});

	it('getCookieConsent возвращает null до выбора', () => {
		expect(getCookieConsent()).toBeNull();
		expect(hasAnalyticsConsent()).toBe(false);
	});

	it('setCookieConsent essential', () => {
		setCookieConsent('essential');
		expect(getCookieConsent()).toBe('essential');
		expect(hasAnalyticsConsent()).toBe(false);
	});

	it('setCookieConsent analytics', () => {
		setCookieConsent('analytics');
		expect(getCookieConsent()).toBe('analytics');
		expect(hasAnalyticsConsent()).toBe(true);
	});

	it('игнорирует неизвестные значения в storage', () => {
		localStorage.setItem(KEY, 'garbage');
		expect(getCookieConsent()).toBeNull();
	});
});
