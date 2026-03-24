import { useLogout } from '../../hooks/useLogout';

export const LogoutButton = () => {
  const logoutMutation = useLogout();

  return (
    <button
      type="button"
      onClick={() => logoutMutation.mutate()}
      disabled={logoutMutation.isPending}
      className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {logoutMutation.isPending ? 'Signing out...' : 'Sign out'}
    </button>
  );
};
