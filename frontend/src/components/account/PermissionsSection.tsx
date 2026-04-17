const formatDate = (value: string | null) => {
  if (!value) return 'Not set';
  return new Date(value).toLocaleString();
};

export const PermissionsSection = ({ profile }: { profile: any }) => {
  return (
    <>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <p className="text-xs uppercase tracking-[0.18em] text-white/45">Permissions</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span
            className={
              profile.permissions.isAdmin
                ? 'rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-100'
                : 'rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70'
            }
          >
            {profile.permissions.isAdmin ? 'Admin' : 'Member'}
          </span>
          {profile.permissions.moderatorCategoryIds.length > 0 ? (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70">
              Moderator in {profile.permissions.moderatorCategoryIds.length} categories
            </span>
          ) : null}
        </div>
        {profile.permissions.moderatorCategoryIds.length > 0 ? (
          <div className="mt-4 rounded-xl border border-white/8 bg-black/10 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-white/45">
              Moderator category IDs
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.permissions.moderatorCategoryIds.map((categoryId: string) => (
                <code
                  key={categoryId}
                  className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-xs text-white/75"
                >
                  {categoryId}
                </code>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <p className="text-xs uppercase tracking-[0.18em] text-white/45">Write access</p>
        {profile.activeBan ? (
          <div className="mt-4 rounded-xl border border-red-300/20 bg-red-500/10 p-4">
            <p className="text-sm font-medium text-red-200">Active ban</p>
            <p className="mt-2 text-sm leading-6 text-red-100/85">
              {profile.activeBan.reason}
            </p>
            <p className="mt-3 text-xs text-red-100/70">
              Expires: {formatDate(profile.activeBan.expiresAt)}
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-500/10 p-4">
            <p className="text-sm font-medium text-emerald-200">No active restrictions</p>
            <p className="mt-2 text-sm text-emerald-100/80">
              You can currently create posts, threads, reports, and reactions.
            </p>
          </div>
        )}
      </section>
    </>
  );
};
