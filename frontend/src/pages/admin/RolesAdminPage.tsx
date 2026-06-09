import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { assignRole, revokeRole } from '../../api/moderation.api';
import { getCategories } from '../../api/threads.api';
import { PublicUser, Role } from '../../api/types';
import { getMentionSuggestions } from '../../api/users.api';
import { Button } from '../../components/ui/button';
import { AutocompleteInput } from '../../components/ui/autocomplete';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { normalizeApiError } from '../../lib/apiErrors';
import { getAvatarVariantUrl } from '../../lib/avatar';

export const RolesAdminPage = () => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [role, setRole] = useState<Role>('moderator');
  const [categoryId, setCategoryId] = useState<string>('');
  const [message, setMessage] = useState<string | null>(null);

  const userId = user?.id.trim()??'';

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const categories = categoriesData?.data ?? [];

  const categoryRequired = role === 'moderator';
  const canSubmit = userId.length > 0 && (!categoryRequired || Boolean(categoryId));

  const payload = useMemo(() => {
    return {
      userId,
      role,
      categoryId: categoryRequired ? categoryId || null : null,
    };
  }, [userId, role, categoryId, categoryRequired]);

  const assignMutation = useMutation({
    mutationFn: () => assignRole(payload),
    onSuccess: async () => {
      setMessage('Role assigned.');
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
    },
    onError: (err) => setMessage(normalizeApiError(err).message),
  });

  const revokeMutation = useMutation({
    mutationFn: () => revokeRole(payload),
    onSuccess: async () => {
      setMessage('Role revoked.');
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
    },
    onError: (err) => setMessage(normalizeApiError(err).message),
  });

  const fetchUsers = useCallback(async (q: string) => {
    const result = await getMentionSuggestions(q, 5);
    return result.data;
  }, []);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Roles</h1>
          <p className="mt-2 text-white/70">
            Assign or revoke moderator/admin roles. Member is implicit.
          </p>
        </div>

        <Link
          className="text-sm text-white/60 hover:text-cyan-200"
          to="/moderation/audit?action=role_assigned"
        >
          Open audit log
        </Link>
      </div>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-white/70">
            User ID (UUID or search by username)
            <div className="mt-1">
              <AutocompleteInput<PublicUser>
                placeholder="Paste UUID or type username..."
                minQueryLength={2}
                fetchData={fetchUsers}
                onSelect={setUser}
                getItemId={(u) => u.id}
                loadingText="Searching users..."
                renderValue={(item) => item.username}
                renderItem={(u) => (
                  <div className="flex w-full min-w-0 items-center gap-2">
                    {u.avatar ? (
                      <img
                        src={
                          getAvatarVariantUrl(u.avatar, 'preview') ??
                          getAvatarVariantUrl(u.avatar, 'original') ??
                          undefined
                        }
                        alt={u.username}
                        className="h-6 w-6 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/5 text-[10px] font-medium text-cyan-200">
                        {u.username[0]?.toUpperCase() ?? '?'}
                      </div>
                    )}
                    <span className="truncate text-sm text-white/90">@{u.username}</span>
                  </div>
                )}
              />
            </div>
          </label>

          <label className="text-sm text-white/70">
            Role
            <div className="mt-1">
              <Select
                value={role}
                onValueChange={(value) => {
                  const next = value as Role;
                  setRole(next);
                  if (next === 'admin') setCategoryId('');
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="moderator">moderator</SelectItem>
                  <SelectItem value="admin">admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </label>

          <label className="text-sm text-white/70 md:col-span-2">
            Category (required for moderator)
            <div className="mt-1">
              <Select
                value={categoryId || '__none__'}
                onValueChange={(value) => setCategoryId(value === '__none__' ? '' : value)}
                disabled={!categoryRequired}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Select category</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={!canSubmit || assignMutation.isPending}
            onClick={() => {
              setMessage(null);
              assignMutation.mutate();
            }}
          >
            Assign
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!canSubmit || revokeMutation.isPending}
            onClick={() => {
              setMessage(null);
              revokeMutation.mutate();
            }}
          >
            Revoke
          </Button>
        </div>

        {message ? <p className="mt-3 text-sm text-white/70">{message}</p> : null}
      </div>
    </div>
  );
};
