---
description: Step-by-step guide for adding a new frontend page (page component, API module, query hook)
---

## Adding a New Frontend Page

### 1. API module

Add a request function in `frontend/src/api/<feature>.api.ts`:
```ts
export async function getSomething(id: string): Promise<Something> {
  const { data } = await apiClient.get(`/something/${id}`);
  return data.data;
}
```

### 2. Query key

Add a key to `frontend/src/lib/queryKeys.ts`:
```ts
something: {
  byId: (id: string) => ['something', id],
}
```

### 3. Page component

Create `frontend/src/pages/<FeatureName>Page.tsx`:
- Use `useQuery` for reads, `useMutation` for writes (TanStack Query v5)
- Use `useParams()` / `useSearchParams()` from React Router v6
- Auth state only from Zustand `useAuthStore()`
- Field errors via `form.setError()`, form-level errors via `<FormError />`, network errors via `toast.error()`
- Read skill `forum-react-query-pages` for full patterns

### 4. Register the route

Add route to `frontend/src/main.tsx` inside the appropriate `<Route>` wrapper:
- Public page → inside `<Route element={<AppLayout />}>`
- Auth-required → inside `<ProtectedRoute />`
- Moderator-only → inside `<ModeratorRoute />`
- Admin-only → inside `<AdminRoute />`

### 5. Link / navigation

Add link in `frontend/src/components/layout/` (Header, Sidebar) or inside the parent page where appropriate.
