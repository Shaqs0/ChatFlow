import { ChatArea } from '../../features/chatarea/ChatArea';
import { Sidebar } from '../../widgets/sidebar/ui/Sidebar';


export function MainPage() {
	return (
		<div className='flex h-screen'>
			<div className='w-87.5'>
				<Sidebar />
			</div>
			<div className='w-full'>
				<ChatArea />
			</div>
		</div>
	);
}
