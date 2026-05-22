import { describe, expect, it } from 'vitest';
import { normalizeSessionInfo } from './settingsApi';

describe('normalizeSessionInfo', () => {
	it('поддерживает PascalCase из бэка', () => {
		const s = normalizeSessionInfo({
			SessionId: 'sid-1',
			Device: 'Phone',
			Browser: 'Chrome',
			Os: 'Android',
			Country: 'RU',
			City: 'Moscow',
			IpAddress: '1.2.3.4',
			CreateAt: '2025-01-01T00:00:00Z',
			LastUsedAt: '2025-01-02T00:00:00Z',
			IsYou: true,
		});
		expect(s.sessionId).toBe('sid-1');
		expect(s.device).toBe('Phone');
		expect(s.isYou).toBe(true);
	});
});
