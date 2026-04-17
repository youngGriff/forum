import { useQuery } from '@tanstack/react-query';
import { getAccountProfile } from '../api/auth.api';
import { normalizeApiError } from '../lib/apiErrors';
import { queryKeys } from '../lib/queryKeys';
import { AccountSummarySection } from '../components/account/AccountSummarySection';
import { ProfileSettingsSection } from '../components/account/ProfileSettingsSection';
import { SecuritySettingsSection } from '../components/account/SecuritySettingsSection';
import { PermissionsSection } from '../components/account/PermissionsSection';
import { ThreadSubscriptionsSection } from '../components/account/ThreadSubscriptionsSection';

export const AccountPage = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.account.profile(),
    queryFn: getAccountProfile,
  });

  const profile = data?.data;
  const errorMessage = error ? normalizeApiError(error).message : null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-3xl border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.15),_transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6 shadow-[0_30px_90px_-45px_rgba(34,211,238,0.35)]">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/80">Account</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Profile & access</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">
          Your private account summary, verification state, moderation access, and current forum
          restrictions in one place.
        </p>
      </div>

      {isLoading ? <p className="mt-6 text-white/55">Loading account...</p> : null}
      {errorMessage ? <p className="mt-6 text-sm text-red-400">{errorMessage}</p> : null}

      {profile ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
          <div className="space-y-6">
            <AccountSummarySection profile={profile} />
            <ProfileSettingsSection profile={profile} />
          </div>

          <div className="space-y-6">
            <SecuritySettingsSection />
            <PermissionsSection profile={profile} />
          </div>
        </div>
      ) : null}

      <ThreadSubscriptionsSection />
    </div>
  );
};
