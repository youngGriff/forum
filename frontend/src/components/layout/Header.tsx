import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { notificationStore } from '../../store/notificationStore';
import { authStore } from '../../store/authStore';
import { LogoutButton } from './LogoutButton';
import { Input } from '../ui/input';
import { Button } from '../ui/button';

export const Header = () => {
  const unread = notificationStore((s) => s.unreadCount);
  const user = authStore((s) => s.user);
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim();
  const isSearchQueryValid = normalizedQuery.length >= 3 && normalizedQuery.length <= 25;

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQuery(params.get('q') ?? '');
  }, [location.search]);

  return (
    <header className="flex flex-col gap-4 border-b border-white/10 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
      <Link to="/" className="text-xl font-semibold tracking-tight text-white">
        Forum
      </Link>

      <form
        className="flex w-full max-w-xl items-center gap-2 lg:flex-1 lg:justify-center"
        onSubmit={(event) => {
          event.preventDefault();
          if (!query.trim()) {
            navigate('/search');
            return;
          }

          navigate(`/search?q=${encodeURIComponent(query.trim())}`);
        }}
      >
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search threads"
            className="pl-10"
            maxLength={25}
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          className="shrink-0"
          disabled={normalizedQuery.length > 0 && !isSearchQueryValid}
        >
          Search
        </Button>
      </form>

      <div className="flex items-center gap-3 text-sm text-white/70">
        {user ? (
          <>
            <Link className="transition hover:text-cyan-200" to="/notifications">
              Notifications ({unread})
            </Link>
            <Link
              className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3 text-white/80 transition hover:border-cyan-300/20 hover:text-cyan-200 sm:inline-flex"
              to="/account"
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.username}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-400/20 text-[10px] font-bold text-cyan-300">
                  {user.username[0].toUpperCase()}
                </div>
              )}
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
