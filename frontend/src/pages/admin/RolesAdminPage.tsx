import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { assignRole, revokeRole } from '../../api/moderation.api';
import { getCategories } from '../../api/threads.api';
import { Role } from '../../api/types';
import { normalizeApiError } from '../../lib/apiErrors';

export const RolesAdminPage = () => {
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<Role>('moderator');
  const [categoryId, setCategoryId] = useState<string>('');
  const [message, setMessage] = useState<string | null>(null);

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const categories = categoriesData?.data ?? [];

  const categoryRequired = role === 'moderator';
  const canSubmit = userId.trim().length > 0 && (!categoryRequired || Boolean(categoryId));

  const payload = useMemo(() => {
    return {
      userId: userId.trim(),
      role,
      categoryId: categoryRequired ? categoryId || null : null,
    };
  }, [userId, role, categoryId, categoryRequired]);

  const assignMutation = useMutation({
    mutationFn: () => assignRole(payload),
    onSuccess: () => setMessage('Role assigned.'),
    onError: (err) => setMessage(normalizeApiError(err).message),
  });

  const revokeMutation = useMutation({
    mutationFn: () => revokeRole(payload),
    onSuccess: () => setMessage('Role revoked.'),
    onError: (err) => setMessage(normalizeApiError(err).message),
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold">Roles</h1>
      <p className="mt-2 text-white/70">Assign or revoke moderator/admin roles. Member is implicit.</p>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-white/70">
            User ID
            <input
              className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="UUID"
            />
          </label>

          <label className="text-sm text-white/70">
            Role
            <select
              className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none"
              value={role}
              onChange={(e) => {
                const next = e.target.value as Role;
                setRole(next);
                if (next === 'admin') setCategoryId('');
              }}
            >
              <option value="moderator">moderator</option>
              <option value="admin">admin</option>
            </select>
          </label>

          <label className="text-sm text-white/70 md:col-span-2">
            Category (required for moderator)
            <select
              className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none disabled:opacity-60"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={!categoryRequired}
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canSubmit || assignMutation.isPending}
            onClick={() => {
              setMessage(null);
              assignMutation.mutate();
            }}
            className="rounded-lg bg-cyan-300 px-4 py-2 font-medium text-[#071018] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Assign
          </button>
          <button
            type="button"
            disabled={!canSubmit || revokeMutation.isPending}
            onClick={() => {
              setMessage(null);
              revokeMutation.mutate();
            }}
            className="rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 font-medium text-white/85 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Revoke
          </button>
        </div>

        {message ? <p className="mt-3 text-sm text-white/70">{message}</p> : null}
      </div>
    </div>
  );
};

