/**
 * Яндекс.Метрика (tag.js). Счётчик из `VITE_YANDEX_METRIKA_ID`.
 * Загрузчик и параметры `init` совпадают с официальным сниппетом Метрики.
 * @see https://yandex.ru/support/metrica/code/counter-initialize.html
 */

type YmFn = (id: number | string, method: string, ...args: unknown[]) => void;

declare global {
	interface Window {
		ym?: YmFn;
		dataLayer?: unknown[];
	}
}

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

function injectMetrikaTag(counter: string): void {
	const r = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
	const i = 'ym';

	(function (
		m: Window,
		e: Document,
		t: string,
		r: string,
		ii: string,
		k?: HTMLScriptElement,
		a?: Element | null,
	) {
		type YmStub = ((...args: unknown[]) => void) & { a?: unknown[]; l?: number };
		const w = m as Window & Record<string, unknown>;
		w[ii] =
			(w[ii] as YmStub) ||
			function (...args: unknown[]) {
				const stub = w[ii] as YmStub;
				(stub.a = stub.a || []).push(args);
			};
		(w[ii] as YmStub).l = 1 * new Date().getTime();
		for (let j = 0; j < e.scripts.length; j++) {
			if (e.scripts[j].src === r) {
				return;
			}
		}
		k = e.createElement(t) as HTMLScriptElement;
		a = e.getElementsByTagName(t)[0];
		k.async = true;
		k.src = r;
		a?.parentNode?.insertBefore(k, a);
	})(window, document, 'script', r, i);
}

export function initYandexMetrika(id: string | undefined): void {
	if (typeof window === 'undefined' || typeof document === 'undefined') return;
	const trimmed = id?.trim();
	if (!trimmed || !/^\d+$/.test(trimmed)) return;
	if (initializedFor === trimmed) return;

	initializedFor = trimmed;
	counterId = trimmed;
	const idNum = Number(trimmed);

	injectMetrikaTag(trimmed);

	window.dataLayer = window.dataLayer || [];

	window.ym?.(idNum, 'init', {
		ssr: true,
		webvisor: true,
		clickmap: true,
		ecommerce: 'dataLayer',
		referrer: document.referrer,
		url: location.href,
		accurateTrackBounce: true,
		trackLinks: true,
	});

	appendNoscript(trimmed);
}

export function getYandexMetrikaCounterId(): string | null {
	return counterId;
}

export function yandexMetrikaHit(fullUrl: string): void {
	if (!counterId || typeof window.ym !== 'function') return;
	window.ym(Number(counterId), 'hit', fullUrl);
}
