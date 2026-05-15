/** Совпадает с ChatFlow.Service.ImageService: минимальный размер после кропа. */
export const PROFILE_PHOTO_MIN_SIDE_PX = 500;

/** Лимит размера файла до отправки (совпадает с ImageService.MaxFileSize). */
export const PROFILE_PHOTO_MAX_BYTES = 4 * 1024 * 1024;

export class ProfilePhotoTooSmallError extends Error {
	readonly code = 'PROFILE_PHOTO_TOO_SMALL' as const;
	readonly width: number;
	readonly height: number;

	constructor(width: number, height: number) {
		super('PROFILE_PHOTO_TOO_SMALL');
		this.name = 'ProfilePhotoTooSmallError';
		this.width = width;
		this.height = height;
	}
}

export class ProfilePhotoTooLargeError extends Error {
	readonly code = 'PROFILE_PHOTO_TOO_LARGE' as const;
	readonly maxBytes: number;

	constructor(maxBytes: number) {
		super('PROFILE_PHOTO_TOO_LARGE');
		this.name = 'ProfilePhotoTooLargeError';
		this.maxBytes = maxBytes;
	}
}

export class ProfilePhotoDecodeError extends Error {
	readonly code = 'PROFILE_PHOTO_DECODE' as const;

	constructor(cause?: unknown) {
		super('PROFILE_PHOTO_DECODE');
		this.name = 'ProfilePhotoDecodeError';
		this.cause = cause;
	}
}

function baseFileName(name: string): string {
	const trimmed = name.trim();
	const dot = trimmed.lastIndexOf('.');
	if (dot <= 0) return 'photo';
	return trimmed.slice(0, dot) || 'photo';
}

/**
 * Для POST /users/me/avatar бэкенд принимает только image/jpeg (UserController).
 * PNG/WebP конвертируем в JPEG; проверяем размер и минимум 500×500 как на сервере.
 */
export async function prepareProfilePhotoForUpload(file: File): Promise<File> {
	if (file.size === 0) {
		throw new ProfilePhotoDecodeError();
	}
	if (file.size > PROFILE_PHOTO_MAX_BYTES) {
		throw new ProfilePhotoTooLargeError(PROFILE_PHOTO_MAX_BYTES);
	}

	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch (e) {
		throw new ProfilePhotoDecodeError(e);
	}

	try {
		if (bitmap.width < PROFILE_PHOTO_MIN_SIDE_PX || bitmap.height < PROFILE_PHOTO_MIN_SIDE_PX) {
			throw new ProfilePhotoTooSmallError(bitmap.width, bitmap.height);
		}

		const mime = (file.type ?? '').toLowerCase();
		const isJpeg = mime === 'image/jpeg' || mime === 'image/jpg';
		if (isJpeg) {
			return file;
		}

		const canvas = document.createElement('canvas');
		canvas.width = bitmap.width;
		canvas.height = bitmap.height;
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			throw new ProfilePhotoDecodeError();
		}
		ctx.drawImage(bitmap, 0, 0);

		const blob = await new Promise<Blob>((resolve, reject) => {
			canvas.toBlob(
				(b) => (b ? resolve(b) : reject(new ProfilePhotoDecodeError())),
				'image/jpeg',
				0.92,
			);
		});

		if (blob.size > PROFILE_PHOTO_MAX_BYTES) {
			throw new ProfilePhotoTooLargeError(PROFILE_PHOTO_MAX_BYTES);
		}

		const outName = `${baseFileName(file.name)}.jpg`;
		return new File([blob], outName, { type: 'image/jpeg', lastModified: Date.now() });
	} finally {
		bitmap.close();
	}
}
