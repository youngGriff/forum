---
description: Start the full local development environment (docker + backend + frontend)
---

## Starting Local Development

1. Start infrastructure (PostgreSQL, MinIO):
// turbo
```bash
docker-compose up -d postgres
```

2. Start backend dev server (hot reload):
// turbo
```bash
cd backend && npm run dev
```

3. Start frontend dev server:
// turbo
```bash
cd frontend && npm run dev
```

Services:
- Backend: http://localhost:3000
- Frontend: http://localhost:5173
- DB: localhost:5432

To start everything at once (all services including backend/frontend in Docker):
```bash
docker-compose up
```
