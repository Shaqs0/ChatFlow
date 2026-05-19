import { openPersonInfo } from '@/features/viewPersonInfo/model/viewPersonStore';

type Props = {
	senderId: string;
	displayName: string;
};

export function MessageItemSenderName({ senderId, displayName }: Props) {
	return (
		<button
			type="button"
			onClick={(e) => {
				e.stopPropagation();
				openPersonInfo(senderId);
			}}
			onPointerDown={(e) => e.stopPropagation()}
			className="max-w-full break-words pl-0.5 text-left text-[15px] font-semibold leading-tight tracking-tight text-[#2b9ce6] underline-offset-2 hover:underline dark:text-sky-400"
		>
			{displayName}
		</button>
	);
}
