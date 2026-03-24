import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { assignRole, revokeRole } from '../../api/moderation.api';
import { getCategories } from '../../api/threads.api';
import { Role } from '../../api/types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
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
            <Input
              className="mt-1"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="UUID"
            />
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
