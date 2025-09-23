import { ChatArea } from '../../features/chatarea/ChatArea';
import { Sidebar } from '../../widgets/sidebar/ui/Sidebar';
import { useParams } from '@tanstack/react-router';

export function MainPage() {
	const params = useParams({ strict: false });
	const chatId = params.chatId;

	return (
		<div className="flex h-[100vh]">
			<div className="w-[350px]">
				<Sidebar />
			</div>
			<div className="w-full">
				<ChatArea chatId={chatId} />
			</div>
		</div>
	);
}
