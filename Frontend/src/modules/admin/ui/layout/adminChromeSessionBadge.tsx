import { useQuery } from '@tanstack/react-query';
import { adminFetchMe } from '@/modules/admin/api/adminAuthApi';
import { adminApiUrl } from '@/shared/config/env';

type Props = {
	className?: string;
};

/** Компактный индикатор сессии для узких экранов (нижняя навигация без блока «профиль»). */
export function AdminChromeSessionBadge({ className }: Props) {
	const configOk = Boolean(adminApiUrl);
	const { data: me } = useQuery({
		queryKey: ['admin', 'me'],
		queryFn: adminFetchMe,
		enabled: configOk,
		staleTime: 60_000,
	});

	return (
		<div
			className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-semibold text-white ring-2 ring-white/90 shadow-sm ${className ?? ''}`}
			title={me?.email ?? 'Администратор'}
			aria-label={me?.email ? `Сессия: ${me.email}` : 'Администратор'}
		>
			{(me?.email?.charAt(0) ?? '?').toUpperCase()}
		</div>
	);
}
