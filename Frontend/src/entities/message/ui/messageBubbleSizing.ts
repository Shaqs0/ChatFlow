/**
 * Ширина по тексту (`w-fit`), только верхний предел на длинные сообщения.
 * Отдельный min-width не задаём — иначе «Привет» сидит в широкой полосе впустую.
 */
export const MESSAGE_BUBBLE_WIDTH_CLASSNAME =
	'box-border max-w-[min(42rem,calc(100vw-2.25rem))] w-fit shrink-0';
