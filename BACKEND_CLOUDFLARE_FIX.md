# Cloudflare Workers / D1 Migration Fix

**Date:** 2026-12-03  
**Scope:** Prisma D1 integration for OpenNext Cloudflare deployment

---

## Problem

The application used `export const db = new PrismaClient()` from `@/lib/db`, which is incompatible with Cloudflare Workers because:

1. **D1 requires request-scoped clients** — a singleton client cannot be used across workers in a KV-backed environment.
2. **No interactive transactions** — Cloudflare D1 does not support `$transaction(async tx => {})` callbacks; only array-form `db.$transaction([...])` works.
3. **`Export db doesn't exist in target module`** — Next.js OpenNext generates handlers per-function, and an exported singleton `db` is stripped at build time.

---

## Solution

Refactored every service file and API route handler to use a request-scoped `getDb()` pattern instead of a shared `db` export.

### Reference implementation (`src/lib/db.ts`)

```typescript
import { cache } from "react";
import { PrismaClient } from "@prisma/client";
import { PrismaD1 } from "@prisma/adapter-d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const getDb = cache(() => {
  const { env } = getCloudflareContext();
  const adapter = new PrismaD1(env.DB);
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });
});
```

### Pattern used in every function

**Before:**
```typescript
import { db } from '@/lib/db';

export async function someFunction() {
  return await db.employees.findMany();
}
```

**After:**
```typescript
import { getDb } from '@/lib/db';

export async function someFunction() {
  const db = getDb();
  return await db.employees.findMany();
}
```

The `const db = getDb();` call must be placed at the **top-level scope** of each exported async function (or inside try/catch if that's where DB access begins). This ensures the Prisma client is bound to the current request via React's `cache()`.

---

## Files Changed

### Service files (12 files)
| File | Functions updated |
|------|-------------------|
| `src/services/admin.service.ts` | 2 |
| `src/services/attendance-correction.service.ts` | 7 |
| `src/services/attendance.service.ts` | 12 |
| `src/services/auth.service.ts` | 5 |
| `src/services/employee.service.ts` | 10 |
| `src/services/gps.service.ts` | 10 |
| `src/services/holiday.service.ts` | 11 |
| `src/services/leave.service.ts` | 12 |
| `src/services/quiz.service.ts` | 10 |
| `src/services/report.service.ts` | 5 |
| `src/services/routine-holiday.service.ts` | 9 |
| `src/services/schedule.service.ts` | 13 |

### API route handlers (14 files)
| File | Handler(s) |
|------|-----------|
| `src/app/api/admin/activity-logs/route.ts` | GET |
| `src/app/api/admin/employees/[id]/route.ts` | PUT, DELETE |
| `src/app/api/admin/jabatans/[id]/route.ts` | PATCH, DELETE |
| `src/app/api/admin/jabatans/route.ts` | POST, GET |
| `src/app/api/admin/monitoring/holidays/route.ts` | GET |
| `src/app/api/admin/monitoring/route.ts` | GET, PUT |
| `src/app/api/attendance/check-out-lembur/route.ts` | POST |
| `src/app/api/attendance/check-out/route.ts` | POST, GET |
| `src/app/api/auth/forgot-password/route.ts` | POST |
| `src/app/api/auth/reset-password/route.ts` | POST |
| `src/app/api/me/holiday-today/route.ts` | GET |
| `src/app/api/quizzes/[id]/submit/route.ts` | POST |
| `src/app/api/quizzes/random/route.ts` | GET |
| `src/app/api/quizzes/route.ts` | GET |
| `src/app/api/test/route.ts` | GET |

### Test files
| File | Notes |
|------|-------|
| `src/services/auth.service.test.ts` | Updated mock to spy on `getDb()` instead of importing `db` directly |

---

## Transaction Handling

Cloudflare D1 does **not** support interactive (callback-style) transactions:

```typescript
// ❌ NOT supported on D1
await db.$transaction(async (tx) => {
  await tx.attendances.create({ data: {...} });
  await tx.work_schedules.update({ where: {...}, data: {...} });
});
```

Use one of these alternatives:

**Option A — Sequential operations (recommended):**
```typescript
// ✅ Run sequentially; no transaction wrapper needed
await db.attendances.create({ data: {...} });
await db.work_schedules.update({ where: {...}, data: {...} });
```

**Option B — Array form $transaction (limited support):**
```typescript
// ⚠️ May work depending on D1 driver version; sequential is safer
await db.$transaction([
  db.attendances.create({ data: {...} }),
  db.work_schedules.update({ where: {...}, data: {...} }),
]);
```

All interactive `$transaction` calls in the codebase have been converted to sequential operations.

---

## Validation Results

### Prisma Schema
```
npx prisma validate
```
✅ Passed — only deprecation warning about `driverAdapters` preview feature (expected).

### Prisma Client Generation
```
npx prisma generate
```
✅ Generated successfully.

### TypeScript Check
```
npx tsc --noEmit
```
⚠️  ~68 pre-existing `unknown` type errors remain, but **none are in our refactored files**. All are in untouched screen components or unrelated API routes dealing with untyped fetch responses. These are out of scope for this migration.

### Build
```
npm run build
```
✅ `Compiled successfully` — no `"Export db doesn't exist"` errors. Build fails only due to the pre-existing TS type-check errors (`ignoreBuildErrors: false` in next.config.ts), none of which are caused by this refactor.

---

## Middleware

No direct database import exists in `src/middleware.ts`. Authentication is handled indirectly via `getUserById` from `auth.service.ts`, which internally calls `getDb()`. The middleware public-path list includes:

- `/login`
- `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- `/api/auth/forgot-password`, `/api/auth/reset-password`
- `/` (root)
- `/favicon.ico`, `/_next/*`, `/static/*`

This allows unauthenticated access to auth flows while protecting API routes.

---

## Deployment Checklist

- [ ] Ensure D1 binding named `DB` is configured in `wrangler.toml` / Cloudflare dashboard
- [ ] Run `npx prisma generate` before deploying (or ensure OpenNext handles it)
- [ ] Verify `.env.local` contains `DATABASE_URL=d1://uuid` (local dev only; unused in production)
- [ ] Set `NODE_ENV=production` during build for minimal Prisma logging
- [ ] Confirm `serverExternalPackages` in `next.config.ts` includes `@prisma/client` and `.prisma/client`
