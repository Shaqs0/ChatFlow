import { useEffect, useState } from 'react';
import { fetchPinnedMessagesFx } from '../model/fetchPinnedMessagesFx';
import { motion, AnimatePresence } from 'framer-motion';

type PinnedMessage = {
  messageId: string;
  text: string;
};

type Props = {
  chatId: string;
};

export function PinnedMessagesPanel({ chatId }: Props) {
	const [pinned, setPinned] = useState<{ count: number; messages: PinnedMessage[] }>({
		count: 0,
		messages: [],
	});
	const [open, setOpen] = useState(false);

	useEffect(() => {
		if (chatId) {
			fetchPinnedMessagesFx({ chatId }).then((res) => {
				setPinned({
					count: res.countPinnedMessage,
					messages: res.messages || [],
				});
			});
		}
	}, [chatId]);

	if (!pinned.count) return null;

	const first = pinned.messages[0];

	return (
		<>
			<div
				className="sticky top-0 z-10 flex cursor-pointer items-center justify-between border-b bg-gray-50 px-4 py-2 transition hover:bg-gray-100"
				onClick={() => setOpen(true)}
			>
				<div className="flex flex-col overflow-hidden">
					<span className="text-xs font-medium text-gray-500">
            Закреплённые сообщения ({pinned.count})
					</span>
					<span className="max-w-[240px] truncate text-sm text-gray-800">
						{first?.text}
					</span>
				</div>

				<svg
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="h-4 w-4 text-gray-500"
				>
					<path d="M6 9l6 6 6-6" />
				</svg>
			</div>

			<AnimatePresence>
				{open && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm"
						onClick={() => setOpen(false)}
					>
						<motion.div
							initial={{ y: 50, opacity: 0 }}
							animate={{ y: 0, opacity: 1 }}
							exit={{ y: 50, opacity: 0 }}
							className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-lg"
							onClick={(e) => e.stopPropagation()}
						>
							<div className="mb-3 flex items-center justify-between">
								<h2 className="text-lg font-semibold text-gray-800">
                  Закреплённые сообщения
								</h2>
								<button
									onClick={() => setOpen(false)}
									className="rounded-full p-1 hover:bg-gray-100"
								>
									<svg
										xmlns="http://www.w3.org/2000/svg"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="h-5 w-5 text-gray-500"
									>
										<line x1="18" y1="6" x2="6" y2="18" />
										<line x1="6" y1="6" x2="18" y2="18" />
									</svg>
								</button>
							</div>

							<div className="flex flex-col gap-3">
								{pinned.messages.map((msg) => (
									<div
										key={msg.messageId}
										className="rounded-xl border bg-gray-50 p-3 transition hover:bg-gray-100"
									>
										<p className="line-clamp-3 text-sm text-gray-800">
											{msg.text}
										</p>
									</div>
								))}
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
