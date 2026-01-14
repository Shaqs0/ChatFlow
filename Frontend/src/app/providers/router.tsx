import { RouterProvider } from '@tanstack/react-router';
import { router } from '@/app/providers/router.instance';


export function AppRouterProvider() {
	return <RouterProvider router={router} />;
}
