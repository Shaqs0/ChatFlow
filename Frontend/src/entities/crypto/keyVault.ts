import { createEvent, createStore } from 'effector';
import { getItem } from '@/shared/storage/secureStore';
import { decryptWithPassword } from '@/shared/crypto/webcrypto';
import { importRsaOaepPrivateKeyFromPkcs8 } from './messageCrypto';

/**
 * In-memory хранилище расшифрованного приватного ключа устройства.
 *
 * Решение по UX: пользователь вводит пароль повторно при первом открытии
 * секретного чата (как Telegram passcode). Ключ не сохраняется в IDB как
 * non-extractable CryptoKey: после refresh страницы — спрашиваем пароль ещё раз.
 *
 * Очищается на logout и на выгрузку вкладки (естественно, т.к. в памяти).
 */

export type EncryptedPrivateKeyBlob = {
	cipherBase64: string;
	ivBase64: string;
	saltBase64: string;
};

/** RSA-OAEP private key, готовый к decrypt. Не extractable. */
let cachedPrivateKey: CryptoKey | null = null;

export const privateKeyUnlocked = createEvent<void>();
export const privateKeyLocked = createEvent<void>();

export const $privateKeyUnlocked = createStore<boolean>(false)
	.on(privateKeyUnlocked, () => true)
	.on(privateKeyLocked, () => false);

/**
 * Расшифровать сохранённый приватный ключ, импортировать как RSA-OAEP key
 * и закэшировать в памяти текущей вкладки.
 *
 * Бросает понятную ошибку: 'NoKey' (нет ключа в IDB) или 'BadPassword'
 * (PBKDF2-decrypt упал).
 */
export async function unlockPrivateKey(login: string, password: string): Promise<void> {
	if (!login.trim()) {
		throw new Error('NoKey');
	}

	const blob = await getItem<EncryptedPrivateKeyBlob>(`privateKey:${login}`);
	if (!blob || !blob.cipherBase64 || !blob.ivBase64 || !blob.saltBase64) {
		throw new Error('NoKey');
	}

	let pkcs8: ArrayBuffer;
	try {
		pkcs8 = await decryptWithPassword(
			blob.cipherBase64,
			blob.ivBase64,
			blob.saltBase64,
			password,
		);
	} catch {
		throw new Error('BadPassword');
	}

	let imported: CryptoKey;
	try {
		imported = await importRsaOaepPrivateKeyFromPkcs8(pkcs8);
	} catch {
		throw new Error('BadPassword');
	}

	cachedPrivateKey = imported;
	privateKeyUnlocked();
}

export function getCachedPrivateKey(): CryptoKey | null {
	return cachedPrivateKey;
}

/** Сбросить кэшированный ключ (logout). */
export function lockPrivateKey(): void {
	cachedPrivateKey = null;
	privateKeyLocked();
}
