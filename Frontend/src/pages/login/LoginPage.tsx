import { Logo } from '../../shared/assets';
import { LoginForm } from '../../features/auth/ui/LoginForm/LoginForm';

export function LoginPage() {
	return (
		<div className="flex min-h-screen w-full flex-col">
			<header className="pt-5 pl-5">
				<Logo />
			</header>

			<main className="flex flex-1 items-center justify-center">
				<LoginForm />
			</main>

			<footer />
		</div>
	);
}
