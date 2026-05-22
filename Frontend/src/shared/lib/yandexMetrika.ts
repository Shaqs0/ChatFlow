import { hasAnalyticsConsent } from '@/shared/lib/cookieConsent';
import { yandexMetrikaId } from '@/shared/config/env';

type YmFn = (id: number | string, method: string, ...args: unknown[]) => void;

declare global {
	interface Window {
		ym?: YmFn;
		dataLayer?: unknown[];
	}
}

const TAG_SRC = 'https://mc.yandex.ru/metrika/tag.js';

let counterId: string | null = null;
let initializedFor: string | null = null;

const NOSCRIPT_ID = 'yandex-metrika-noscript';

function appendNoscript(counter: string): void {
	if (typeof document === 'undefined') return;
	if (document.getElementById(NOSCRIPT_ID)) return;
	const ns = document.createElement('noscript');
	ns.id = NOSCRIPT_ID;
	ns.innerHTML = `<div><img src="https://mc.yandex.ru/watch/${counter}" style="position:absolute; left:-9999px;" alt="" /></div>`;
	document.body.appendChild(ns);
}

function hasMetrikaScript(): boolean {
	return [...document.scripts].some((s) => s.src.includes('mc.yandex.ru/metrika/tag.js'));
}

function runInitWhenYmReady(idNum: number, attempt = 0): void {
	if (typeof window.ym === 'function') {
		runInit(idNum);
		return;
	}
	if (attempt >= 40) return;
	setTimeout(() => runInitWhenYmReady(idNum, attempt + 1), 50);
}

function runInit(idNum: number): void {
	window.dataLayer = window.dataLayer || [];

	window.ym?.(idNum, 'init', {
		webvisor: true,
		clickmap: true,
		ecommerce: 'dataLayer',
		referrer: document.referrer,
		url: location.href,
		accurateTrackBounce: true,
		trackLinks: true,
	});
}

export function initYandexMetrika(id: string | undefined): void {
	if (typeof window === 'undefined' || typeof document === 'undefined') return;

	const trimmed = id?.trim();
	if (!trimmed || !/^\d+$/.test(trimmed)) {
		if (import.meta.env.DEV) {
			console.info(
				'[Yandex.Metrika] Счётчик не включён: добавьте в Frontend/.env строку VITE_YANDEX_METRIKA_ID=<номер> и перезапустите `npm run dev` / `pnpm dev`.',
			);
		}
		return;
	}

	if (initializedFor === trimmed) return;
	initializedFor = trimmed;
	counterId = trimmed;
	const idNum = Number(trimmed);

	appendNoscript(trimmed);

	if (hasMetrikaScript()) {
		runInitWhenYmReady(idNum);
		return;
	}

	const script = document.createElement('script');
	script.async = true;
	script.src = TAG_SRC;
	script.onload = () => {
		runInit(idNum);
	};
	script.onerror = () => {
		if (import.meta.env.DEV) {
			console.error(
				'[Yandex.Metrika] Не удалось загрузить tag.js (сеть, блокировщик рекламы, расширение). Проверьте вкладку Network для',
				TAG_SRC,
			);
		}
	};
	const first = document.getElementsByTagName('script')[0];
	first?.parentNode?.insertBefore(script, first);
}

export function getYandexMetrikaCounterId(): string | null {
	return counterId;
}

export function yandexMetrikaHit(fullUrl: string): void {
	if (!counterId || typeof window.ym !== 'function') return;
	window.ym(Number(counterId), 'hit', fullUrl);
}

export function initYandexMetrikaIfConsented(): void {
	if (!hasAnalyticsConsent()) return;
	initYandexMetrika(yandexMetrikaId);
}
