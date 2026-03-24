import { Link } from 'react-router-dom';
import { notificationStore } from '../../store/notificationStore';
import { authStore } from '../../store/authStore';
import { LogoutButton } from './LogoutButton';

export const Header = () => {
  const unread = notificationStore((s) => s.unreadCount);
  const user = authStore((s) => s.user);

  return (
    <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
      <Link to="/" className="text-xl font-semibold tracking-tight text-white">
        Forum
      </Link>

      <div className="flex items-center gap-3 text-sm text-white/70">
        {user ? (
          <>
            <Link className="transition hover:text-cyan-200" to="/notifications">
              Notifications ({unread})
            </Link>
            <Link
              className="hidden rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-white/80 transition hover:border-cyan-300/20 hover:text-cyan-200 sm:inline-flex"
              to="/account"
            >
              @{user.username}
            </Link>
            <LogoutButton />
          </>
        ) : (
          <>
            <Link className="transition hover:text-cyan-200" to="/login">
              Sign in
            </Link>
            <Link
              className="rounded-lg bg-cyan-300 px-3 py-2 font-medium text-[#071018] transition hover:bg-cyan-200"
              to="/register"
            >
              Create account
            </Link>
          </>
        )}
      </div>
    </header>
  );
};
