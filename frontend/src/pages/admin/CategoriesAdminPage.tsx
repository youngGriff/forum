import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Category } from '../../api/types';
import { createCategory, getCategories, updateCategory } from '../../api/threads.api';
import { normalizeApiError } from '../../lib/apiErrors';
import { Link } from 'react-router-dom';

type FormState = {
  name: string;
  slug: string;
  description: string;
  displayOrder: string;
};

const slugify = (raw: string): string => {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

const isValidSlug = (slug: string): boolean => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

const toFormState = (category: Category): FormState => ({
  name: category.name,
  slug: category.slug,
  description: category.description,
  displayOrder: String(category.displayOrder),
});

const parseDisplayOrder = (value: string): number | null => {
  if (!value.trim()) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.trunc(parsed);
};

export const CategoriesAdminPage = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [createForm, setCreateForm] = useState<FormState>({
    name: '',
    slug: '',
    description: '',
    displayOrder: '0',
  });

  const categories = useMemo(() => data?.data ?? [], [data]);
  const nextDisplayOrder = useMemo(() => {
    if (categories.length === 0) return 0;
    return Math.max(...categories.map((c) => c.displayOrder)) + 1;
  }, [categories]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingCategory = useMemo(
    () => categories.find((c) => c.id === editingId) ?? null,
    [categories, editingId],
  );
  const [editForm, setEditForm] = useState<FormState | null>(null);

  const createMutation = useMutation({
    mutationFn: (input: { name: string; slug: string; description: string; displayOrder: number }) =>
      createCategory(input),
    onSuccess: async () => {
      setFormError(null);
      setSuccess('Category created.');
      setCreateForm({ name: '', slug: '', description: '', displayOrder: '0' });
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => {
      const parsed = normalizeApiError(err);
      setSuccess(null);
      setFormError(parsed.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (input: {
      id: string;
      patch: Partial<{ name: string; slug: string; description: string; displayOrder: number }>;
    }) => updateCategory(input.id, input.patch),
    onSuccess: async () => {
      setFormError(null);
      setSuccess('Category updated.');
      setEditingId(null);
      setEditForm(null);
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => {
      const parsed = normalizeApiError(err);
      setSuccess(null);
      setFormError(parsed.message);
    },
  });

  const onStartEdit = (category: Category) => {
    setSuccess(null);
    setFormError(null);
    setEditingId(category.id);
    setEditForm(toFormState(category));
  };

  const onCancelEdit = () => {
    setEditingId(null);
    setEditForm(null);
  };

  const onCreate = () => {
    setSuccess(null);
    setFormError(null);

    const name = createForm.name.trim();
    const description = createForm.description.trim();
    const slug = slugify(createForm.slug);

    if (!name) {
      setFormError('Name is required.');
      return;
    }
    if (!slug) {
      setFormError('Slug is required.');
      return;
    }
    if (!isValidSlug(slug)) {
      setFormError('Slug format is invalid. Use lowercase letters, numbers, and hyphens.');
      return;
    }
    if (!description) {
      setFormError('Description is required.');
      return;
    }

    const displayOrderRaw = createForm.displayOrder.trim()
      ? createForm.displayOrder
      : String(nextDisplayOrder);
    const displayOrder = parseDisplayOrder(displayOrderRaw);
    if (displayOrder == null) {
      setFormError('Display order must be a number.');
      return;
    }

    createMutation.mutate({
      name,
      slug,
      description,
      displayOrder,
    });
  };

  const onUpdate = () => {
    if (!editingId || !editForm || !editingCategory) return;
    setSuccess(null);
    setFormError(null);

    const name = editForm.name.trim();
    const slug = slugify(editForm.slug);
    const description = editForm.description.trim();

    if (!name) {
      setFormError('Name is required.');
      return;
    }
    if (!slug) {
      setFormError('Slug is required.');
      return;
    }
    if (!isValidSlug(slug)) {
      setFormError('Slug format is invalid. Use lowercase letters, numbers, and hyphens.');
      return;
    }
    if (!description) {
      setFormError('Description is required.');
      return;
    }

    const displayOrder = parseDisplayOrder(editForm.displayOrder);
    if (displayOrder == null) {
      setFormError('Display order must be a number.');
      return;
    }

    const patch: Partial<{
      name: string;
      slug: string;
      description: string;
      displayOrder: number;
    }> = {};

    if (name !== editingCategory.name) patch.name = name;
    if (slug !== editingCategory.slug) patch.slug = slug;
    if (description !== editingCategory.description) patch.description = description;
    if (displayOrder !== editingCategory.displayOrder) patch.displayOrder = displayOrder;

    if (Object.keys(patch).length === 0) {
      setSuccess('No changes.');
      return;
    }

    updateMutation.mutate({ id: editingId, patch });
  };

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Categories</h1>
          <p className="mt-2 text-white/70">Admin tools for creating and editing categories.</p>
        </div>
      </div>

      {(formError || success) && (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          {formError && <p className="text-sm text-red-400">{formError}</p>}
          {success && <p className="text-sm text-emerald-300">{success}</p>}
        </div>
      )}

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <h2 className="text-lg font-medium">Create category</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-sm text-white/70">Name</label>
            <input
              className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
              value={createForm.name}
              onChange={(e) =>
                setCreateForm((s) => {
                  const nextName = e.target.value;
                  const next = { ...s, name: nextName };
                  if (!s.slug.trim()) {
                    next.slug = slugify(nextName);
                  }
                  return next;
                })
              }
            />
          </div>
          <div>
            <label className="text-sm text-white/70">Slug</label>
            <input
              className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
              value={createForm.slug}
              onChange={(e) => setCreateForm((s) => ({ ...s, slug: e.target.value }))}
              onBlur={() =>
                setCreateForm((s) => ({ ...s, slug: s.slug ? slugify(s.slug) : s.slug }))
              }
              placeholder="dev, gaming, ..."
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm text-white/70">Description</label>
            <textarea
              className="mt-1 min-h-24 w-full resize-y rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
              value={createForm.description}
              onChange={(e) => setCreateForm((s) => ({ ...s, description: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-sm text-white/70">Display order</label>
            <input
              className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
              value={createForm.displayOrder}
              onChange={(e) => setCreateForm((s) => ({ ...s, displayOrder: e.target.value }))}
              inputMode="numeric"
              placeholder={String(nextDisplayOrder)}
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              disabled={createMutation.isPending}
              onClick={onCreate}
              className="w-full rounded-lg bg-cyan-300 px-3 py-2 font-medium text-[#071018] transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Create
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-white/50">
          If you are not an admin, the backend will reject this with 403.
        </p>
      </section>

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <h2 className="text-lg font-medium">Existing categories</h2>

        {isLoading ? (
          <p className="mt-4 text-white/60">Loading...</p>
        ) : (
          <div className="mt-4 space-y-3">
            {categories.map((category) => (
              <div
                key={category.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-white/60">
                      <span>{category.slug}</span>
                      <span className="text-white/30">·</span>
                      <Link className="text-cyan-200/90 hover:text-cyan-200" to={`/c/${category.slug}`}>
                        Open
                      </Link>
                    </div>
                    <h3 className="text-lg font-medium">{category.name}</h3>
                    <p className="mt-2 text-sm text-white/60">{category.description}</p>
                    <p className="mt-2 text-xs text-white/50">Order: {category.displayOrder}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartEdit(category)}
                    className="rounded-lg border border-white/15 bg-white/[0.02] px-3 py-2 text-sm text-white/80 transition hover:border-cyan-300/40 hover:bg-white/[0.04]"
                  >
                    Edit
                  </button>
                </div>

                {editingId === category.id && editForm && (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div>
                      <label className="text-sm text-white/70">Name</label>
                      <input
                        className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
                        value={editForm.name}
                        onChange={(e) =>
                          setEditForm((s) => {
                            if (!s) return s;
                            const nextName = e.target.value;
                            const next = { ...s, name: nextName };
                            if (!s.slug.trim()) {
                              next.slug = slugify(nextName);
                            }
                            return next;
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white/70">Slug</label>
                      <input
                        className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
                        value={editForm.slug}
                        onChange={(e) =>
                          setEditForm((s) => (s ? { ...s, slug: e.target.value } : s))
                        }
                        onBlur={() =>
                          setEditForm((s) => (s ? { ...s, slug: s.slug ? slugify(s.slug) : s.slug } : s))
                        }
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-sm text-white/70">Description</label>
                      <textarea
                        className="mt-1 min-h-24 w-full resize-y rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
                        value={editForm.description}
                        onChange={(e) =>
                          setEditForm((s) => (s ? { ...s, description: e.target.value } : s))
                        }
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white/70">Display order</label>
                      <input
                        className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-white outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-400/30"
                        value={editForm.displayOrder}
                        onChange={(e) =>
                          setEditForm((s) => (s ? { ...s, displayOrder: e.target.value } : s))
                        }
                        inputMode="numeric"
                      />
                    </div>
                    <div className="flex items-end gap-2">
                      <button
                        type="button"
                        disabled={updateMutation.isPending}
                        onClick={onUpdate}
                        className="flex-1 rounded-lg bg-cyan-300 px-3 py-2 font-medium text-[#071018] transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        disabled={updateMutation.isPending}
                        onClick={onCancelEdit}
                        className="rounded-lg border border-white/15 bg-white/[0.02] px-3 py-2 text-sm text-white/80 transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
