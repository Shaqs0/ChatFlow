import { Logo, LogoDark } from '@/shared/assets';

type BrandedLogoProps = {
	className?: string;
};

export function BrandedLogo({ className = '' }: BrandedLogoProps) {
	return (
		<span className="inline-flex shrink-0 items-center justify-center">
			<Logo className={`${className} dark:hidden`} />
			<LogoDark className={`${className} hidden dark:block`} />
		</span>
	);
}
