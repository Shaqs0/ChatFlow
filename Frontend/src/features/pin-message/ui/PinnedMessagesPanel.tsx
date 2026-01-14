import { useEffect, useState } from 'react';
import { fetchPinnedMessagesFx } from '@/features/pin-message/model/fetchPinnedMessagesFx';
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
				className="flex cursor-pointer items-center gap-3 border-b border-gray-200/50 bg-white px-4 py-2.5 transition-colors hover:bg-gray-50"
				onClick={() => setOpen(true)}
			>
				<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-500/10">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						className="h-4 w-4 text-blue-500"
					>
						<rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
						<path d="M7 11V7a5 5 0 0 1 10 0v4" />
					</svg>
				</div>

				<div className="flex min-w-0 flex-1 flex-col overflow-hidden">
					<div className="flex items-center gap-1.5">
						<span className="text-xs font-medium text-gray-600">
							Закреплено
						</span>
						{pinned.count > 1 && (
							<span className="text-xs text-gray-500">
								· {pinned.count}
							</span>
						)}
					</div>
					<span className="truncate text-sm text-gray-900">
						{first?.text || 'Закреплённое сообщение'}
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
					className="h-4 w-4 shrink-0 text-gray-400"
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
						className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm"
						onClick={() => setOpen(false)}
					>
						<motion.div
							initial={{ y: 20, opacity: 0, scale: 0.95 }}
							animate={{ y: 0, opacity: 1, scale: 1 }}
							exit={{ y: 20, opacity: 0, scale: 0.95 }}
							transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
							className="max-h-[80vh] w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
							onClick={(e) => e.stopPropagation()}
						>
							<div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/50 px-5 py-4">
								<div className="flex items-center gap-3">
									<div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/10">
										<svg
											xmlns="http://www.w3.org/2000/svg"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
											className="h-5 w-5 text-blue-500"
										>
											<rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
											<path d="M7 11V7a5 5 0 0 1 10 0v4" />
										</svg>
									</div>
									<h2 className="text-lg font-semibold text-gray-900">
										Закреплённые сообщения
									</h2>
									{pinned.count > 1 && (
										<span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-600">
											{pinned.count}
										</span>
									)}
								</div>
								<button
									onClick={() => setOpen(false)}
									className="rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-600"
								>
									<svg
										xmlns="http://www.w3.org/2000/svg"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="h-5 w-5"
									>
										<line x1="18" y1="6" x2="6" y2="18" />
										<line x1="6" y1="6" x2="18" y2="18" />
									</svg>
								</button>
							</div>

							<div className="overflow-y-auto p-4" style={{ maxHeight: 'calc(80vh - 80px)' }}>
								<div className="flex flex-col gap-2">
									{pinned.messages.map((msg, index) => (
										<div
											key={msg.messageId}
											className="group rounded-lg border border-gray-200 bg-white p-3.5 transition-all hover:border-blue-300 hover:bg-blue-50/30"
										>
											<div className="mb-1.5 flex items-center gap-2">
												<span className="text-xs font-medium text-gray-500">
													#{index + 1}
												</span>
												<div className="h-1 w-1 rounded-full bg-gray-300" />
												<span className="text-xs text-gray-400">
													Закреплено
												</span>
											</div>
											<p className="line-clamp-4 text-sm leading-relaxed text-gray-900">
												{msg.text}
											</p>
										</div>
									))}
								</div>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
