import { CHAT_MEDIA_MAX_FILES } from '@/shared/config/chatMediaConstants';

export { CHAT_MEDIA_MAX_FILES };
export const CHAT_MEDIA_MAX_FILE_BYTES = 500 * 1024 * 1024;
export const CHAT_MEDIA_MAX_TOTAL_BYTES = 2 * 1024 * 1024 * 1024;

export type MediaValidationCode =
	| 'too_many_files'
	| 'file_too_large'
	| 'total_too_large'
	| 'empty';

export function validateMediaFiles(files: File[]): MediaValidationCode | null {
	if (files.length === 0) return 'empty';
	if (files.length > CHAT_MEDIA_MAX_FILES) return 'too_many_files';
	let total = 0;
	for (const f of files) {
		if (f.size > CHAT_MEDIA_MAX_FILE_BYTES) return 'file_too_large';
		total += f.size;
	}
	if (total > CHAT_MEDIA_MAX_TOTAL_BYTES) return 'total_too_large';
	return null;
}
