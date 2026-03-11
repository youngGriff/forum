import { Outlet } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { authStore } from '../../store/authStore';
import { refreshSession } from '../../api/auth.api';
import { wsStore } from '../../store/wsStore';

let bootstrapRefreshPromise: Promise<Awaited<ReturnType<typeof refreshSession>> | null> | null =
  null;

const getBootstrapRefreshPromise = () => {
  if (!bootstrapRefreshPromise) {
    bootstrapRefreshPromise = refreshSession().catch(() => null);
  }
  return bootstrapRefreshPromise;
};

export const AppLayout = () => {
  const [loading, setLoading] = useState(true);
  const user = authStore((s) => s.user);
  const setAuth = authStore((s) => s.setAuth);
  const connect = wsStore((s) => s.connect);
  const disconnect = wsStore((s) => s.disconnect);

  useEffect(() => {
    let mounted = true;
    getBootstrapRefreshPromise()
      .then((result) => {
        if (mounted && result) {
          setAuth({
            user: result.data.user,
            activeBan: result.data.activeBan,
            csrfToken: result.data.csrfToken,
            isAdmin: result.data.isAdmin,
            moderatorCategoryIds: result.data.moderatorCategoryIds,
          });
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [setAuth]);

  useEffect(() => {
    if (user) {
      connect();
      return () => disconnect();
    }
    return undefined;
  }, [user, connect, disconnect]);

  if (loading) {
    return <div className="flex h-full items-center justify-center text-white/70">Loading...</div>;
  }

  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
