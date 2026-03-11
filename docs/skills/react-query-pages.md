# React Router + TanStack Query Playbook

## Query Keys

- Always use `frontend/src/lib/queryKeys.ts`
- Invalidate on mutations using the `all()` key when possible

## Page Pattern

- Read route params with `useParams()`
- Fetch with `useQuery({ queryKey, queryFn, enabled })`
- Mutate with `useMutation({ mutationFn, onSuccess: invalidate })`
- Keep UI state in local `useState` (forms, modals)

## URL State (filters/pagination)

- Use `useSearchParams()`
- Keep `status/page` in the URL for shareable moderation pages

## Error Handling

- Parse API errors via `normalizeApiError(err)`
- Prefer showing field errors through the shared validation store
- Prefer showing non-field errors as a single message in the page

