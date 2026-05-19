import { createFileRoute } from '@tanstack/react-router';
import { LoginPage } from '../../pages/login/loginPage';

export const Route = createFileRoute('/login')({
	component: () => <LoginPage />,
});
