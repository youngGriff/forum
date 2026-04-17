import { Link } from 'react-router-dom';

const formatDate = (value: string | null) => {
  if (!value) return 'Not set';
  return new Date(value).toLocaleString();
};

export const AccountSummarySection = ({ profile }: { profile: any }) => {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-white/55">Username</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">
            @{profile.user.username}
          </h2>
        </div>
        <span
          className={
            profile.user.emailVerifiedAt
              ? 'rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200'
              : 'rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200'
          }
        >
          {profile.user.emailVerifiedAt ? 'Email verified' : 'Email not verified'}
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-white/8 bg-black/10 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">Email</p>
          <p className="mt-2 break-all text-sm text-white/80">{profile.user.email}</p>
          {!profile.user.emailVerifiedAt ? (
            <Link
              className="mt-3 inline-flex text-sm font-medium text-cyan-300 transition hover:text-cyan-200"
              to={`/resend-verification?email=${encodeURIComponent(profile.user.email)}`}
            >
              Resend verification email
            </Link>
          ) : null}
        </div>
        <div className="rounded-xl border border-white/8 bg-black/10 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">Joined</p>
          <p className="mt-2 text-sm text-white/80">{formatDate(profile.user.createdAt)}</p>
        </div>
        <div className="rounded-xl border border-white/8 bg-black/10 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">Verified at</p>
          <p className="mt-2 text-sm text-white/80">
            {formatDate(profile.user.emailVerifiedAt)}
          </p>
        </div>
      </div>
    </section>
  );
};
