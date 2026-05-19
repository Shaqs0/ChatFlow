import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '@/features/auth/model/authGuard';
import { FavoritesPage } from '@/pages/favorites/favoritesPage';

export const Route = createFileRoute('/favorites')({
	beforeLoad: requireAuth('/login'),
	component: () => <FavoritesPage />,
});
