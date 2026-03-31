import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { banUser, getUserBans, unbanUser } from '../../api/moderation.api';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { normalizeApiError } from '../../lib/apiErrors';

export const BanPage = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [unbanDialogOpen, setUnbanDialogOpen] = useState(false);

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
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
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
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
    },
    onError: (err) => setError(normalizeApiError(err).message),
  });

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Ban User</h1>
          <p className="mt-2 text-white/70">User: {id}</p>
        </div>

        {id ? (
          <Link
            className="text-sm text-white/60 hover:text-cyan-200"
            to={`/moderation/audit?targetUserId=${id}`}
          >
            View audit history
          </Link>
        ) : null}
      </div>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-sm text-white/70">Create ban</p>
        <div className="mt-3 space-y-3">
          <Textarea
            className="min-h-24 resize-y"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (10-500 chars)"
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="text-sm text-white/60">
              Expires at (optional):
              <Input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="ml-2 inline-flex w-auto min-w-[220px]"
              />
            </label>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={banMutation.isPending || !reason.trim() || reason.trim().length < 10}
                onClick={() => {
                  setError(null);
                  banMutation.mutate();
                }}
              >
                Ban
              </Button>
              <AlertDialog open={unbanDialogOpen} onOpenChange={setUnbanDialogOpen}>
                <AlertDialogTrigger asChild>
                  <Button type="button" variant="secondary" disabled={unbanMutation.isPending}>
                    Unban active
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Revoke the active ban?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will revoke the current active ban for this user and restore write
                      access.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel asChild>
                      <Button variant="secondary">Cancel</Button>
                    </AlertDialogCancel>
                    <AlertDialogAction asChild>
                      <Button
                        disabled={unbanMutation.isPending}
                        onClick={() => {
                          setError(null);
                          unbanMutation.mutate(undefined, {
                            onSuccess: () => setUnbanDialogOpen(false),
                          });
                        }}
                      >
                        Revoke ban
                      </Button>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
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
                Expires: {b.expiresAt ? new Date(b.expiresAt).toLocaleString() : 'never'}
              </p>
              <p className="mt-1 text-xs text-white/50">
                Revoked: {b.revokedAt ? new Date(b.revokedAt).toLocaleString() : 'not revoked'}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
