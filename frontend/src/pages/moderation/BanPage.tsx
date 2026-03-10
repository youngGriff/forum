import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { banUser, getUserBans, unbanUser } from '../../api/moderation.api';
import { normalizeApiError } from '../../lib/apiErrors';

export const BanPage = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['moderation', 'bans', id],
    queryFn: () => getUserBans(id ?? ''),
    enabled: Boolean(id),
  });

  const banMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Missing user id');
      const expiresAtIso = expiresAt ? new Date(expiresAt).toISOString() : null;
      return banUser(id, { reason: reason.trim(), expiresAt: expiresAtIso });
    },
    onSuccess: async () => {
      setError(null);
      setReason('');
      setExpiresAt('');
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'bans', id] });
    },
    onError: (err) => setError(normalizeApiError(err).message),
  });

  const unbanMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Missing user id');
      return unbanUser(id);
    },
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'bans', id] });
    },
    onError: (err) => setError(normalizeApiError(err).message),
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold">Ban User</h1>
      <p className="mt-2 text-white/70">User: {id}</p>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-sm text-white/70">Create ban</p>
        <div className="mt-3 space-y-3">
          <textarea
            className="min-h-24 w-full resize-y rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (10-500 chars)"
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="text-sm text-white/60">
              Expires at (optional):
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="ml-2 rounded-md border border-white/15 bg-white/[0.03] px-2 py-1 text-white outline-none"
              />
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={banMutation.isPending || !reason.trim() || reason.trim().length < 10}
                onClick={() => {
                  setError(null);
                  banMutation.mutate();
                }}
                className="rounded-lg bg-red-400 px-4 py-2 font-medium text-[#141010] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Ban
              </button>
              <button
                type="button"
                disabled={unbanMutation.isPending}
                onClick={() => {
                  setError(null);
                  unbanMutation.mutate();
                }}
                className="rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 font-medium text-white/85 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Unban active
              </button>
            </div>
          </div>
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
        </div>
      </div>

      <div className="mt-6">
        <h2 className="text-lg font-semibold">Ban History</h2>
        {isLoading ? <p className="mt-3 text-white/50">Loading...</p> : null}
        <div className="mt-3 space-y-3">
          {data?.data.length ? null : !isLoading ? (
            <p className="text-sm text-white/60">No bans.</p>
          ) : null}

          {data?.data.map((b) => (
            <article key={b.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm text-white/80">
                <span className="text-white/50">Reason:</span> {b.reason}
              </p>
              <p className="mt-2 text-xs text-white/50">
                Created: {new Date(b.createdAt).toLocaleString()}
                {' · '}
                Expires:{' '}
                {b.expiresAt ? new Date(b.expiresAt).toLocaleString() : 'never'}
              </p>
              <p className="mt-1 text-xs text-white/50">
                Revoked:{' '}
                {b.revokedAt ? new Date(b.revokedAt).toLocaleString() : 'not revoked'}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
