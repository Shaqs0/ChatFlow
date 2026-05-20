const UI_AVATARS_BASE = 'https://ui-avatars.com/api/';

const DEFAULT_BACKGROUND = 'E9EEF5';
const DEFAULT_COLOR = '1D4ED8';

export type BuildUiAvatarsUrlOptions = {
	/** Hex без `#` */
	background?: string;
	/** Hex без `#` */
	color?: string;
	/** Сторона квадрата в px (параметр `size` у ui-avatars) */
	size?: number;
	/** Обрезка подписи до отправки (по умолчанию 64) */
	maxNameLength?: number;
};

/**
 * URL placeholder-аватара с буквами через ui-avatars.com.
 */
export function buildUiAvatarsUrl(name: string, opts: BuildUiAvatarsUrlOptions = {}): string {
	const max = opts.maxNameLength ?? 64;
	const trimmed = name.trim().slice(0, max);
	const label = trimmed.length ? trimmed : '?';
	const params = new URLSearchParams({
		name: label,
		background: opts.background ?? DEFAULT_BACKGROUND,
		color: opts.color ?? DEFAULT_COLOR,
	});
	if (opts.size != null) {
		params.set('size', String(opts.size));
	}
	return `${UI_AVATARS_BASE}?${params.toString()}`;
}
