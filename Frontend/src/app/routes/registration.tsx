import { createFileRoute } from '@tanstack/react-router';
import RegisterPage from '../../pages/register/registerPage';

export const Route = createFileRoute('/registration')({
	component: () => <RegisterPage />,
});
