import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button/button';
import { AVATAR_CROP_PIXELS } from '@/shared/lib/avatarCropConstants';

export type AvatarCropResult = { file: File };

type Props = {
	imageUrl: string;
	title: string;
	hint?: string;
	cancelLabel: string;
	confirmLabel: string;
	isLoading?: boolean;
	onCancel: () => void;
	onConfirm: (crop: AvatarCropResult) => void | Promise<void>;
};

const MAX_DISPLAY_PX = 300;
const ZOOM_MAX_CAP = 6;

function computeZoomMax(nw: number, nh: number): number {
	const capByImage = Math.min(nw, nh) / AVATAR_CROP_PIXELS;
	return Math.max(1, Math.min(ZOOM_MAX_CAP, capByImage));
}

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
	const { t } = useTranslation();
	const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
	const [zoom, setZoom] = useState(1);
	const [offset, setOffset] = useState({ x: 0, y: 0 });
	const baseFitRef = useRef(1);
	const layoutRef = useRef({
		baseFit: 1,
		imgW: 0,
		imgH: 0,
		cropDisp: 0,
		naturalSide: AVATAR_CROP_PIXELS,
	});
	const offsetRef = useRef(offset);
	const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
	const layoutKeyRef = useRef('');
	const cropWheelRef = useRef<HTMLDivElement>(null);
	const sourceImgRef = useRef<HTMLImageElement | null>(null);

	useEffect(() => {
		offsetRef.current = offset;
	}, [offset]);

	useEffect(() => {
		setZoom(1);
		layoutKeyRef.current = '';
		sourceImgRef.current = null;
	}, [imageUrl]);

	useEffect(() => {
		let cancelled = false;
		const img = new Image();
		img.crossOrigin = 'anonymous';
		img.onload = () => {
			if (cancelled) return;
			const nw = img.naturalWidth;
			const nh = img.naturalHeight;
			baseFitRef.current = Math.min(MAX_DISPLAY_PX / nw, MAX_DISPLAY_PX / nh);
			sourceImgRef.current = img;
			setNatural({ w: nw, h: nh });
		};
		img.src = imageUrl;
		return () => {
			cancelled = true;
			img.onload = null;
		};
	}, [imageUrl]);

	const clampOffset = useCallback((nx: number, ny: number, imgW: number, imgH: number, cropDisp: number) => {
		return {
			x: Math.min(Math.max(0, nx), Math.max(0, imgW - cropDisp)),
			y: Math.min(Math.max(0, ny), Math.max(0, imgH - cropDisp)),
		};
	}, []);

	useEffect(() => {
		if (!natural) return;
		const { w: nw, h: nh } = natural;
		const baseFit = baseFitRef.current;
		const imgW = nw * baseFit;
		const imgH = nh * baseFit;
		const naturalSide = Math.min(Math.min(nw, nh), Math.max(AVATAR_CROP_PIXELS, Math.floor(AVATAR_CROP_PIXELS * zoom)));
		const cropDisp = naturalSide * baseFit;
		layoutRef.current = { baseFit, imgW, imgH, cropDisp, naturalSide };

		const layoutKey = `${imageUrl}|${nw}x${nh}`;
		if (layoutKeyRef.current !== layoutKey) {
			layoutKeyRef.current = layoutKey;
			setOffset({
				x: Math.max(0, (imgW - cropDisp) / 2),
				y: Math.max(0, (imgH - cropDisp) / 2),
			});
		} else {
			setOffset((prev) => clampOffset(prev.x, prev.y, imgW, imgH, cropDisp));
		}
	}, [natural, zoom, imageUrl, clampOffset]);

	useEffect(() => {
		const el = cropWheelRef.current;
		if (!el || !natural) return;
		const zMax = computeZoomMax(natural.w, natural.h);
		const onWheel = (e: WheelEvent) => {
			e.preventDefault();
			e.stopPropagation();
			const step = e.deltaY < 0 ? 1.06 : 1 / 1.06;
			setZoom((z) => Math.min(zMax, Math.max(1, z * step)));
		};
		el.addEventListener('wheel', onWheel, { passive: false });
		return () => el.removeEventListener('wheel', onWheel);
	}, [natural, imageUrl]);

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
			const { imgW, imgH, cropDisp } = layoutRef.current;
			const dx = e.clientX - d.sx;
			const dy = e.clientY - d.sy;
			setOffset(clampOffset(d.ox + dx, d.oy + dy, imgW, imgH, cropDisp));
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

	const handleConfirm = useCallback(async () => {
		if (!natural) return;
		const img = sourceImgRef.current;
		if (!img?.complete || img.naturalWidth < 1) return;

		const { baseFit, naturalSide } = layoutRef.current;
		const leftN = Math.round(offset.x / baseFit);
		const topN = Math.round(offset.y / baseFit);
		const maxL = Math.max(0, natural.w - naturalSide);
		const maxT = Math.max(0, natural.h - naturalSide);
		const l = Math.min(maxL, Math.max(0, leftN));
		const t = Math.min(maxT, Math.max(0, topN));

		const canvas = document.createElement('canvas');
		canvas.width = AVATAR_CROP_PIXELS;
		canvas.height = AVATAR_CROP_PIXELS;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		ctx.drawImage(img, l, t, naturalSide, naturalSide, 0, 0, AVATAR_CROP_PIXELS, AVATAR_CROP_PIXELS);

		const blob = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92),
		);
		if (!blob) return;

		const file = new File([blob], 'avatar-crop.jpg', { type: 'image/jpeg', lastModified: Date.now() });
		await onConfirm({ file });
	}, [natural, offset, onConfirm]);

	if (!natural) {
		return (
			<div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
				<div className="h-40 w-40 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-700/80" />
			</div>
		);
	}

	const { imgW, imgH, cropDisp } = layoutRef.current;
	const zoomMax = computeZoomMax(natural.w, natural.h);
	const zoomSlider = Math.min(zoom, zoomMax);

	return (
		<div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
			<div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-600 dark:bg-slate-900">
				<h3 className="mb-1 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
				{hint ? <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}

				<div
					className="relative mx-auto mb-3 overflow-hidden rounded-xl bg-slate-900/90 ring-1 ring-slate-700/50 touch-none"
					style={{ width: imgW, height: imgH }}
				>
					<img
						src={imageUrl}
						alt=""
						draggable={false}
						className="pointer-events-none block select-none"
						style={{ width: imgW, height: imgH }}
					/>
					<div
						ref={cropWheelRef}
						role="presentation"
						className="absolute cursor-move border-[3px] border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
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

				<div className="mb-4 flex flex-col gap-1.5">
					<label htmlFor="avatar-crop-zoom" className="text-xs font-medium text-slate-600 dark:text-slate-400">
						{t('settings.avatarCropSquareScale')}
					</label>
					<input
						id="avatar-crop-zoom"
						type="range"
						min={1}
						max={zoomMax}
						step={0.02}
						value={zoomSlider}
						onChange={(e) => setZoom(Number(e.target.value))}
						disabled={zoomMax <= 1}
						className="h-2 w-full cursor-pointer accent-[#3390ec] disabled:cursor-not-allowed disabled:opacity-50"
					/>
				</div>

				<div className="flex justify-end gap-2">
					<Button variant="secondary" size="sm" onClick={onCancel} disabled={isLoading}>
						{cancelLabel}
					</Button>
					<Button variant="primary" size="sm" onClick={() => void handleConfirm()} isLoading={isLoading}>
						{confirmLabel}
					</Button>
				</div>
			</div>
		</div>
	);
}
