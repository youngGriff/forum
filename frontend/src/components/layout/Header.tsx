import { Link } from 'react-router-dom';
import { notificationStore } from '../../store/notificationStore';

export const Header = () => {
  const unread = notificationStore((s) => s.unreadCount);

  return (
    <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
      <Link to="/" className="text-xl font-semibold tracking-tight">
        Forum
      </Link>
      <div className="flex items-center gap-4 text-sm text-white/70">
        <Link to="/notifications">Notifications ({unread})</Link>
      </div>
    </header>
  );
};
