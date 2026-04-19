import { RegisterForm } from '../../features/auth/ui/RegisterForm/RegisterForm';
import { Logo } from '../../shared/assets';

export default function RegisterPage() {
	return (
		<div className="flex min-h-screen w-full flex-col">
			<header className="pt-5 pl-5">
				<Logo />
			</header>

			<main className="flex flex-1 items-center justify-center">
				<RegisterForm />
			</main>

			<footer />
		</div>
	);
}
