import { useUnit } from 'effector-react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePerson } from '@/entities/person/model/usePerson';
import { closePersonInfo, $openedPersonId } from '@/features/view-person-info/model/view-person-store';

export function PersonInfoPanel() {
	const [personId, close] = useUnit([$openedPersonId, closePersonInfo]);
	const person = usePerson(personId);

	return (
		<AnimatePresence>
			{personId && (
				<motion.div
					initial={{ x: '100%' }}
					animate={{ x: 0 }}
					exit={{ x: '100%' }}
					transition={{ type: 'spring', stiffness: 300, damping: 30 }}
					className="fixed top-0 right-0 z-50 h-full w-[320px] bg-gray-100 shadow-2xl"
				>
					<div className="flex items-center justify-between border-b p-4">
						<h2 className="text-lg font-semibold">Информация</h2>
						<button onClick={close} className="cursor-pointer text-2xl leading-none">
							&times;
						</button>
					</div>

					{person ? (
						<div className="flex flex-col items-center gap-3 p-4">
							<img
								src={person.image?.url || `
    https://ui-avatars.com/api/?name=${encodeURIComponent(`${person.name} ${person.surname}`
						)}&background=E9EEF5&color=1D4ED8`}
								alt=""
								className="h-16 w-16 rounded-full object-cover"
							/>
							<p className="text-base font-medium">
								{person.surname} {person.name}
							</p>
						</div>
					) : (
						<div className="p-4 text-gray-500">Загрузка...</div>
					)}
				</motion.div>
			)}
		</AnimatePresence>
	);
}
