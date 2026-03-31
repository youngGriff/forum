import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAccountSubscriptions } from '../../api/auth.api';
import { getCategories } from '../../api/threads.api';
import { Button } from '../ui/button';
import { queryKeys } from '../../lib/queryKeys';
import { useIsAdmin } from '../../store/useIsAdmin';
import { useIsAuthenticated } from '../../store/useIsAuthenticated';
import { useModerationAccess } from '../../store/useModerationAccess';

export const Sidebar = () => {
  const [isFollowingExpanded, setIsFollowingExpanded] = useState(true);
  const isAuthenticated = useIsAuthenticated();
  const isAdmin = useIsAdmin();
  const { canModerate } = useModerationAccess();
  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });
  const { data: subscriptions } = useQuery({
    queryKey: queryKeys.account.subscriptions(5),
    queryFn: () => getAccountSubscriptions(5),
    enabled: isAuthenticated,
  });

  return (
    <aside className="hidden w-64 border-r border-white/10 p-4 md:block">
      <nav className="flex flex-col gap-2 text-sm text-white/70">
        <Link to="/">Home</Link>
        <Link to="/search">Search</Link>
        {isAuthenticated ? <Link to="/account">Account</Link> : null}
        {isAuthenticated && isAdmin && (
          <>
            <Link to="/admin/categories" className="text-cyan-200/90">
              Admin: Categories
            </Link>
            <Link to="/admin/roles" className="text-cyan-200/90">
              Admin: Roles
            </Link>
          </>
        )}
        {isAuthenticated && canModerate && (
          <>
            <Link to="/moderation/reports" className="text-cyan-200/90">
              Moderation: Reports
            </Link>
            <Link to="/moderation/audit" className="text-cyan-200/90">
              Moderation: Audit
            </Link>
          </>
        )}
        {subscriptions?.data.length ? (
          <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.03] p-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsFollowingExpanded((current) => !current)}
              className="h-auto w-full justify-between px-0 py-0 text-left hover:bg-transparent"
            >
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-300/75">Following</p>
                <p className="mt-1 text-xs text-white/45">
                  {subscriptions.data.length} active thread
                  {subscriptions.data.length === 1 ? '' : 's'}
                </p>
              </div>
              {isFollowingExpanded ? (
                <ChevronDown className="h-4 w-4 text-white/55" />
              ) : (
                <ChevronRight className="h-4 w-4 text-white/55" />
              )}
            </Button>

            <div
              className={`overflow-hidden transition-[max-height,opacity,margin] duration-200 ease-out ${
                isFollowingExpanded ? 'mt-3 max-h-80 opacity-100' : 'mt-0 max-h-0 opacity-0'
              }`}
            >
              <div className="flex flex-col gap-2">
                {subscriptions.data.map((thread) => (
                  <Link
                    key={thread.id}
                    to={`/t/${thread.id}`}
                    className="rounded-lg border border-white/8 bg-black/10 px-3 py-2 transition hover:border-cyan-300/15 hover:text-cyan-200"
                  >
                    <p className="line-clamp-1 text-sm text-white/80">{thread.title}</p>
                    <p className="mt-1 text-xs text-white/45">{thread.category.name}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : null}
        {data?.data.map((category) => (
          <Link key={category.id} to={`/c/${category.slug}`}>
            {category.name}
          </Link>
        ))}
      </nav>
    </aside>
  );
};
