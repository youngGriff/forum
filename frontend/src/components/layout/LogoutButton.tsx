import { useState } from 'react';
import { useLogout } from '../../hooks/useLogout';

export const LogoutButton = () => {
  const logoutMutation = useLogout();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={logoutMutation.isPending}
        className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {logoutMutation.isPending ? 'Signing out...' : 'Sign out'}
      </button>

      {isOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070d]/75 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#10141c] p-6 shadow-[0_30px_80px_-35px_rgba(34,211,238,0.35)]">
            <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/80">Logout</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Sign out of your account?</h2>
            <p className="mt-3 text-sm leading-6 text-white/65">
              We will clear your current session and send you back to the login page.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={logoutMutation.isPending}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-medium text-white/75 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Stay here
              </button>
              <button
                type="button"
                onClick={() =>
                  logoutMutation.mutate(undefined, {
                    onSettled: () => setIsOpen(false),
                  })
                }
                disabled={logoutMutation.isPending}
                className="rounded-lg bg-cyan-300 px-4 py-2 text-sm font-medium text-[#071018] transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {logoutMutation.isPending ? 'Signing out...' : 'Yes, sign out'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};
