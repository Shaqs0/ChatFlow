/**
 * E2E-шифрование одного сообщения для набора получателей (devices).
 *
 * Формат, согласованный с бэком (см. `Models/Requests/Message.cs` и `MessageData.cs`):
 *  - text: base64( IV(12B) || AES-GCM ciphertext )
 *  - keys: { [deviceId]: base64( RSA-OAEP-SHA256 wrap(rawAesKey) ) }
 *  - signature: base64( SHA-256(blob) )  — placeholder; целостность гарантирует AES-GCM-tag.
 *
 * AES-256-GCM, RSA-OAEP с SHA-256, fresh ключ и IV на каждое сообщение.
 */

const RSA_OAEP_PARAMS: RsaHashedImportParams = {
	name: 'RSA-OAEP',
	hash: 'SHA-256',
};

/* -------- base64 helpers (binary-safe, без атрибутов URL-safe) ------------- */

function arrayBufferToBase64(buffer: ArrayBuffer): string {
	const bytes = new Uint8Array(buffer);
	let binary = '';
	const len = bytes.byteLength;
	for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
	return btoa(binary);
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
	const binary = atob(b64);
	const len = binary.length;
	const bytes = new Uint8Array(len);
	for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
	return bytes.buffer;
}

/* -------- key import -------------------------------------------------------- */

async function importRsaOaepPublicKey(spkiBase64: string): Promise<CryptoKey> {
	const bytes = base64ToArrayBuffer(spkiBase64);
	return crypto.subtle.importKey('spki', bytes, RSA_OAEP_PARAMS, false, ['encrypt']);
}

export async function importRsaOaepPrivateKeyFromPkcs8(pkcs8: ArrayBuffer): Promise<CryptoKey> {
	return crypto.subtle.importKey('pkcs8', pkcs8, RSA_OAEP_PARAMS, false, ['decrypt']);
}

/* -------- основные операции ------------------------------------------------- */

export type RecipientPublicKey = {
	deviceId: string;
	/** Публичный ключ получателя в SPKI Base64 (как отдаёт `/v1/users/{id}/public-keys`). */
	publicKeySpkiBase64: string;
};

export type EncryptedMessagePayload = {
	text: string;
	keys: Record<string, string>;
	signature: string;
};

export async function encryptMessageForRecipients(
	plaintext: string,
	recipients: RecipientPublicKey[],
): Promise<EncryptedMessagePayload> {
	if (recipients.length === 0) {
		throw new Error('encryptMessageForRecipients: no recipients');
	}

	const aesKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
		'encrypt',
		'decrypt',
	]);
	const rawAesKey = await crypto.subtle.exportKey('raw', aesKey);

	const iv = crypto.getRandomValues(new Uint8Array(12));
	const ciphertext = await crypto.subtle.encrypt(
		{ name: 'AES-GCM', iv },
		aesKey,
		new TextEncoder().encode(plaintext),
	);

	const blob = new Uint8Array(iv.byteLength + ciphertext.byteLength);
	blob.set(iv, 0);
	blob.set(new Uint8Array(ciphertext), iv.byteLength);
	const text = arrayBufferToBase64(blob.buffer);

	const seenDeviceIds = new Set<string>();
	const keys: Record<string, string> = {};
	for (const recipient of recipients) {
		if (seenDeviceIds.has(recipient.deviceId)) continue;
		seenDeviceIds.add(recipient.deviceId);
		const recipientKey = await importRsaOaepPublicKey(recipient.publicKeySpkiBase64);
		const wrapped = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, recipientKey, rawAesKey);
		keys[recipient.deviceId] = arrayBufferToBase64(wrapped);
	}

	const signatureBuf = await crypto.subtle.digest('SHA-256', blob.buffer);
	const signature = arrayBufferToBase64(signatureBuf);

	return { text, keys, signature };
}

export type EncryptedIncoming = {
	text: string;
	keys?: Record<string, string> | null;
	signature?: string | null;
};

function normalizeDeviceIdKey(id: string): string {
	return id.trim().replace(/^\{|\}$/g, '').toLowerCase();
}

/**
 * Находит RSA-wrap AES-ключа для текущего устройства: сначала точный ключ словаря,
 * затем без учёта регистра и фигурных скобок у GUID (расхождения JWT / Mongo / клиентов).
 */
function pickWrappedKeyForDevice(keys: Record<string, string>, myDeviceId: string): string | undefined {
	const direct = keys[myDeviceId];
	if (direct) return direct;
	const want = normalizeDeviceIdKey(myDeviceId);
	for (const [k, v] of Object.entries(keys)) {
		if (normalizeDeviceIdKey(k) === want) return v;
	}
	return undefined;
}

/**
 * Расшифровка входящего E2E-сообщения.
 * Возвращает строку plaintext или `null`, если ключ для текущего устройства
 * отсутствует / повреждён / приватный ключ устройства не подходит.
 */
export async function decryptIncomingMessage(
	payload: EncryptedIncoming,
	myDeviceId: string,
	myPrivateKey: CryptoKey,
): Promise<string | null> {
	if (!payload.keys) return null;
	const wrappedB64 = pickWrappedKeyForDevice(payload.keys, myDeviceId);
	if (!wrappedB64) return null;

	let rawAesKey: ArrayBuffer;
	try {
		rawAesKey = await crypto.subtle.decrypt(
			{ name: 'RSA-OAEP' },
			myPrivateKey,
			base64ToArrayBuffer(wrappedB64),
		);
	} catch {
		return null;
	}

	let aesKey: CryptoKey;
	try {
		aesKey = await crypto.subtle.importKey('raw', rawAesKey, { name: 'AES-GCM' }, false, [
			'decrypt',
		]);
	} catch {
		return null;
	}

	let blob: ArrayBuffer;
	try {
		blob = base64ToArrayBuffer(payload.text);
	} catch {
		return null;
	}
	if (blob.byteLength < 13) return null;

	const iv = new Uint8Array(blob, 0, 12);
	const ct = new Uint8Array(blob, 12);

	try {
		const plaintextBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
		return new TextDecoder().decode(plaintextBuf);
	} catch {
		return null;
	}
}

/**
 * Помечено ли сообщение как зашифрованное E2E.
 * Для расшифровки достаточно непустого `keys` (deviceId → wrap); `signature` на клиенте
 * не проверяется — иначе сообщения без поля signature в JSON так и остаются base64.
 */
export function looksLikeEncryptedPayload(payload: EncryptedIncoming): boolean {
	return Boolean(payload.keys && Object.keys(payload.keys).length > 0);
}
