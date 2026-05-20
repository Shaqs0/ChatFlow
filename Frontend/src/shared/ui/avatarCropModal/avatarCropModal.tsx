import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/button/button';
import { AVATAR_CROP_PIXELS } from '@/shared/lib/avatarCropConstants';

export type AvatarCropResult = { top: number; left: number };

type Props = {
	imageUrl: string;
	title: string;
	hint?: string;
	cancelLabel: string;
	confirmLabel: string;
	isLoading?: boolean;
	onCancel: () => void;
	onConfirm: (crop: AvatarCropResult) => void;
};

const MAX_DISPLAY_PX = 300;

export function AvatarCropModal({
	imageUrl,
	title,
	hint,
	cancelLabel,
	confirmLabel,
	isLoading,
	onCancel,
	onConfirm,
}: Props) {
	const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
	const [offset, setOffset] = useState({ x: 0, y: 0 });
	const layoutRef = useRef({ fit: 1, dispW: 0, dispH: 0, cropDisp: 0 });
	const offsetRef = useRef(offset);
	const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

	useEffect(() => {
		offsetRef.current = offset;
	}, [offset]);

	useEffect(() => {
		let cancelled = false;
		const img = new Image();
		img.crossOrigin = 'anonymous';
		img.onload = () => {
			if (cancelled) return;
			const nw = img.naturalWidth;
			const nh = img.naturalHeight;
			const fit = Math.min(MAX_DISPLAY_PX / nw, MAX_DISPLAY_PX / nh);
			const dispW = nw * fit;
			const dispH = nh * fit;
			const cropDisp = AVATAR_CROP_PIXELS * fit;
			layoutRef.current = { fit, dispW, dispH, cropDisp };
			setOffset({
				x: Math.max(0, (dispW - cropDisp) / 2),
				y: Math.max(0, (dispH - cropDisp) / 2),
			});
			setNatural({ w: nw, h: nh });
		};
		img.src = imageUrl;
		return () => {
			cancelled = true;
			img.onload = null;
		};
	}, [imageUrl]);

	const clampOffset = useCallback((nx: number, ny: number) => {
		const { dispW, dispH, cropDisp } = layoutRef.current;
		return {
			x: Math.min(Math.max(0, nx), Math.max(0, dispW - cropDisp)),
			y: Math.min(Math.max(0, ny), Math.max(0, dispH - cropDisp)),
		};
	}, []);

	const onPointerDownCrop = useCallback(
		(e: React.PointerEvent) => {
			e.preventDefault();
			(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
			const o = offsetRef.current;
			dragRef.current = { sx: e.clientX, sy: e.clientY, ox: o.x, oy: o.y };
		},
		[],
	);

	const onPointerMoveCrop = useCallback(
		(e: React.PointerEvent) => {
			if (!dragRef.current) return;
			const d = dragRef.current;
			const dx = e.clientX - d.sx;
			const dy = e.clientY - d.sy;
			setOffset(clampOffset(d.ox + dx, d.oy + dy));
		},
		[clampOffset],
	);

	const onPointerUpCrop = useCallback((e: React.PointerEvent) => {
		if (dragRef.current) {
			try {
				(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
			} catch {
				/* already released */
			}
		}
		dragRef.current = null;
	}, []);

	const handleConfirm = useCallback(() => {
		if (!natural) return;
		const { fit } = layoutRef.current;
		const left = Math.round(offset.x / fit);
		const top = Math.round(offset.y / fit);
		const maxL = Math.max(0, natural.w - AVATAR_CROP_PIXELS);
		const maxT = Math.max(0, natural.h - AVATAR_CROP_PIXELS);
		onConfirm({
			left: Math.min(maxL, Math.max(0, left)),
			top: Math.min(maxT, Math.max(0, top)),
		});
	}, [natural, offset, onConfirm]);

	if (!natural) {
		return (
			<div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
				<div className="h-40 w-40 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-700/80" />
			</div>
		);
	}

	const { dispW, dispH, cropDisp } = layoutRef.current;

	return (
		<div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
			<div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-600 dark:bg-slate-900">
				<h3 className="mb-1 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
				{hint ? <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}

				<div
					className="relative mx-auto mb-4 overflow-hidden rounded-xl bg-slate-900/90 ring-1 ring-slate-700/50 touch-none"
					style={{ width: dispW, height: dispH }}
				>
					<img
						src={imageUrl}
						alt=""
						draggable={false}
						className="pointer-events-none block select-none"
						style={{ width: dispW, height: dispH }}
					/>
					<div
						role="presentation"
						className="absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
						style={{
							width: cropDisp,
							height: cropDisp,
							left: offset.x,
							top: offset.y,
						}}
						onPointerDown={onPointerDownCrop}
						onPointerMove={onPointerMoveCrop}
						onPointerUp={onPointerUpCrop}
						onPointerCancel={onPointerUpCrop}
					/>
				</div>

				<div className="flex justify-end gap-2">
					<Button variant="secondary" size="sm" onClick={onCancel} disabled={isLoading}>
						{cancelLabel}
					</Button>
					<Button variant="primary" size="sm" onClick={handleConfirm} isLoading={isLoading}>
						{confirmLabel}
					</Button>
				</div>
			</div>
		</div>
	);
}
