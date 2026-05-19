import type { ReactNode } from 'react';
import type { useMessageItemViewModel } from '../../model/useMessageItemViewModel';

type ViewModel = ReturnType<typeof useMessageItemViewModel>;

type Props = Pick<ViewModel, 'isMine' | 'bubbleRootProps' | 'bubbleHitboxClass'> & {
	bubble: ReactNode;
	overlays: ReactNode;
};

export function MessageItemPrivateLayout({ isMine, bubbleRootProps, bubbleHitboxClass, bubble, overlays }: Props) {
	return (
		<>
			<div className={`flex min-h-0 w-full min-w-0 ${isMine ? 'justify-end' : 'justify-start'}`}>
				<div {...bubbleRootProps} className={bubbleHitboxClass}>
					{bubble}
				</div>
			</div>
			{overlays}
		</>
	);
}
