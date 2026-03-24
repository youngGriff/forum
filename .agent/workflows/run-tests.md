---
description: Run backend unit tests (vitest)
---

## Running Tests

Run all backend unit tests:
// turbo
```bash
cd backend && npm test
```

Run tests in watch mode during development:
```bash
cd backend && npm test -- --watch
```

Run a single test file:
```bash
cd backend && npm test -- src/domain/use-cases/__tests__/SomeUseCase.test.ts
```

Tests are located in `backend/src/domain/use-cases/__tests__/`.
Every use-case must have a unit test before its route is created.
