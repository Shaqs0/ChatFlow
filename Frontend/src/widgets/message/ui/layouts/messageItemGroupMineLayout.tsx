import type { ReactNode } from 'react';
import type { useMessageItemViewModel } from '../../model/useMessageItemViewModel';

type ViewModel = ReturnType<typeof useMessageItemViewModel>;

type Props = Pick<ViewModel, 'bubbleRootProps' | 'bubbleHitboxClass'> & {
	bubble: ReactNode;
	overlays: ReactNode;
};

export function MessageItemGroupMineLayout({ bubbleRootProps, bubbleHitboxClass, bubble, overlays }: Props) {
	return (
		<>
			<div className="flex min-h-0 min-w-0 w-full justify-end">
				<div {...bubbleRootProps} className={`${bubbleHitboxClass} items-end text-right`}>
					{bubble}
				</div>
			</div>
			{overlays}
		</>
	);
}
