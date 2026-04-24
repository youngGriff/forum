import { Outlet } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { authStore } from '../../store/authStore';
import { notificationStore } from '../../store/notificationStore';
import { getCurrentUser } from '../../api/auth.api';
import { wsStore } from '../../store/wsStore';
import { applyAuthPayload, getBootstrapCurrentUser } from '../../lib/auth';

export const AppLayout = () => {
  const [loading, setLoading] = useState(true);
  const user = authStore((s) => s.user);
  const setAuth = authStore((s) => s.setAuth);
  const clearAuth = authStore((s) => s.clearAuth);
  const resetUnreadCount = notificationStore((s) => s.resetUnreadCount);
  const connect = wsStore((s) => s.connect);
  const disconnect = wsStore((s) => s.disconnect);

  useEffect(() => {
    let mounted = true;
    getBootstrapCurrentUser(getCurrentUser)
      .then((result) => {
        if (!mounted) {
          return;
        }

        if (result) {
          applyAuthPayload(setAuth, result.data);
          return;
        }

        clearAuth();
        resetUnreadCount();
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [clearAuth, resetUnreadCount, setAuth]);

  useEffect(() => {
    if (loading) {
      return undefined;
    }

    connect();
    return () => disconnect();
  }, [loading, user?.id, connect, disconnect]);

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
