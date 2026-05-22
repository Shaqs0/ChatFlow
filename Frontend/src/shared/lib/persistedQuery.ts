import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';

export const PERSISTED_QUERY_STORAGE_KEY = 'chatflow_rq_cache_v1';

export const QUERY_CACHE_BUSTER = '2026-05-chatlist-lm';

export const chatListQueryPersister =
	typeof window !== 'undefined'
		? createAsyncStoragePersister({ storage: window.localStorage, key: PERSISTED_QUERY_STORAGE_KEY })
		: null;

export function shouldPersistChatSidebarQuery(query: { queryKey: readonly unknown[] }): boolean {
	const k = query.queryKey;
	if (!Array.isArray(k) || k[0] !== 'chats') return false;
	if (k[1] === 'list') return true;
	if (k[1] === 'lastMessage' && k[3] === 'e2e') return false;
	return k[1] === 'lastMessage';
}

export async function clearPersistedQueryClient(): Promise<void> {
	try {
		await chatListQueryPersister?.removeClient();
	} catch {
		// ignore
	}
	try {
		localStorage.removeItem(PERSISTED_QUERY_STORAGE_KEY);
	} catch {
		// ignore
	}
}
