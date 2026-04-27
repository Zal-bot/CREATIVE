# Creative Connect — Atomic Execution Prompts

## How to Use This File

This file is the **execution control plane** for the Creative Connect production recovery.
It contains 35 atomic prompts (S1–S35), grouped into 5 phases (A–E).

### Rules

1. **Steps must be executed in strict order** (S1 → S2 → ... → S35).
2. **One agent = one step.** Never combine steps.
3. **Do not skip or reorder steps.** Dependencies exist between them.
4. **Do not modify files outside the current step's scope.** If you see something broken elsewhere, log it and move on.
5. **Do not refactor, redesign, or add features.** Each step does exactly what it says.
6. **If a blocker step fails, halt execution.** Do not proceed to downstream steps.
7. **Each step ends with a verification checklist.** All items must pass before the step is marked complete.

### Critical-Path Blockers

The following steps are on the critical path. If any fails, downstream work is blocked:

- **S1** — Secrets rotation (blocks S2, S6)
- **S6** — Auth middleware (blocks S15)
- **S8** — Enum alignment (blocks S9, S10, S13)
- **S11** — Jobs page crash fix (blocks S16)
- **S16** — Job service implementation (blocks S22, S23, S32)

---

## Phase A — Stabilization

> **Goal:** Eliminate active security vulnerabilities, remove dead code, and establish minimum guardrails.

---

### ✅ S1 — Rotate All Compromised Secrets

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase (PostgreSQL, Edge Functions, Auth) B2B marketplace application. The codebase is in PLACE/. Styling uses Tailwind CSS + shadcn/ui. Auth uses Supabase Auth with @supabase/ssr.

## Step Metadata
- **Step ID:** S1
- **Step Name:** Rotate All Compromised Secrets
- **Category:** Security
- **Phase:** A — Stabilization

## Exact Scope
Rotate Supabase service role key, JWT secret, database password, and Supabase access token via the Supabase dashboard. Update `.env.local` with new values. **DO NOT** change any application code.

## Allowed Changes
- Modify `PLACE/.env.local` to replace old credential values with new ones
- Access Supabase dashboard to rotate keys

## Forbidden Changes
- DO NOT modify any file other than `.env.local`
- DO NOT change application code, configs, or dependencies
- DO NOT commit `.env.local` to git
- DO NOT change environment variable names, only values

## Atomic Actions
1. Open the Supabase dashboard for the Creative Connect project.
2. Navigate to Project Settings → API. Regenerate the `service_role` key. Copy the new value.
3. Navigate to Project Settings → API. Note the new `anon` key if it changed.
4. Navigate to Project Settings → Database. Reset the database password. Copy the new value.
5. Navigate to Project Settings → API. Regenerate the JWT secret if supported, or note the current one.
6. Open `PLACE/.env.local`.
7. Replace `NEXT_PUBLIC_SUPABASE_ANON_KEY` with the current anon key.
8. Replace `SUPABASE_SERVICE_ROLE_KEY` with the new service role key.
9. Replace `SUPABASE_DB_PASSWORD` (or equivalent) with the new database password.
10. Replace `SUPABASE_ACCESS_TOKEN` with a new personal access token generated from supabase.com/dashboard/account/tokens.
11. Save `.env.local`.
12. Run `npm run dev` and confirm the app boots without auth errors.

## Verification Checklist
- [ ] Old service role key returns `401`/`403` when tested via `curl` against the Supabase REST API.
- [ ] Old database password fails to connect via `psql`.
- [ ] `.env.local` contains only new credential values.
- [ ] `npm run dev` starts without authentication or connection errors.
- [ ] No application code files were modified (verify via `git diff --name-only`).

## Common Mistakes / Footguns
- ⚠️ Do NOT regenerate keys without saving the new values first — you will lock yourself out.
- ⚠️ Do NOT commit `.env.local` to the repository. Verify `.gitignore` covers it (if `.gitignore` doesn't exist yet, that's S2).
- ⚠️ Do NOT confuse the `anon` key (public, safe for client) with the `service_role` key (private, full DB access).
- ⚠️ If the app uses any other credentials (e.g., SMTP, external APIs), leave those untouched — they are out of scope.
```

---

### ✅ S2 — Create `.gitignore` and Purge Sensitive Files from History

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Secrets were rotated in S1. This step ensures they can never leak via git.

## Step Metadata
- **Step ID:** S2
- **Step Name:** Create `.gitignore` and Purge Sensitive Files from History
- **Category:** Security / Infra
- **Phase:** A — Stabilization
- **Depends on:** S1

## Exact Scope
Create a proper `.gitignore` covering `.env.local`, `node_modules/`, `.next/`, `.swc/`, `deno.lock`, `tsconfig.tsbuildinfo`. If the repo has git history, use `git filter-repo` or BFG to scrub `.env.local` from all past commits. **DO NOT** modify application code.

## Allowed Changes
- Create `PLACE/.gitignore` (new file)
- Modify git history to remove `.env.local` from all past commits
- Remove tracked-but-ignored files from git index (`git rm --cached`)

## Forbidden Changes
- DO NOT modify any application source code files
- DO NOT delete `.env.local` from the working directory (it must still exist locally)
- DO NOT change any file contents other than `.gitignore`
- DO NOT alter the directory structure of the application

## Atomic Actions
1. Create `PLACE/.gitignore` with the following entries:
   ```
   # dependencies
   node_modules/

   # next.js
   .next/
   out/

   # environment
   .env.local
   .env*.local

   # build
   .swc/
   tsconfig.tsbuildinfo

   # supabase
   deno.lock

   # misc
   .DS_Store
   *.pem
   ```
2. Run `git rm --cached .env.local` (if currently tracked).
3. Run `git rm --cached -r node_modules/` (if currently tracked).
4. Run `git rm --cached -r .next/` (if currently tracked).
5. Check if `.env.local` exists in git history: `git log -p --all -- .env.local`.
6. If yes, install `git-filter-repo` (`pip install git-filter-repo`) or download BFG Repo Cleaner.
7. Run the history purge: `git filter-repo --invert-paths --path .env.local` (or BFG equivalent).
8. Force-push the rewritten history (coordinate with team if shared repo).
9. Verify the purge.

## Verification Checklist
- [ ] `PLACE/.gitignore` exists and contains all required entries.
- [ ] `git status` does not show `.env.local`, `node_modules/`, or `.next/` as tracked.
- [ ] `git log -p --all -- .env.local` returns empty output (no historical traces).
- [ ] `.env.local` still exists on disk in the working directory.
- [ ] No application source code was modified.

## Common Mistakes / Footguns
- ⚠️ `git rm --cached` removes from index only. Without `--cached`, it deletes the file from disk. Always use `--cached`.
- ⚠️ `git filter-repo` rewrites ALL commit hashes. Force-push is required. All collaborators must re-clone.
- ⚠️ Do NOT add `*.env` to `.gitignore` — only `.env.local` and `.env*.local`. Other env templates (`.env.example`) should be tracked.
- ⚠️ Ensure `deno.lock` (230KB) is in `.gitignore` to prevent repo bloat.
```

---

### ✅ S3 — Remove Empty `pages/` Directory

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. The project uses the App Router (`src/app/`). An empty `src/pages/` directory exists, left over from a potential Pages Router setup.

## Step Metadata
- **Step ID:** S3
- **Step Name:** Remove Empty `pages/` Directory
- **Category:** Frontend
- **Phase:** A — Stabilization

## Exact Scope
Delete `src/pages/` (empty directory). Confirm Next.js App Router operates without conflict. **DO NOT** touch `src/app/`.

## Allowed Changes
- Delete `PLACE/src/pages/` directory

## Forbidden Changes
- DO NOT modify any file inside `src/app/`
- DO NOT modify any configuration files
- DO NOT modify any components or other source code
- DO NOT create any new files

## Atomic Actions
1. Verify `PLACE/src/pages/` exists: `ls PLACE/src/pages/`.
2. Verify it is empty: `ls -la PLACE/src/pages/`.
3. Delete the directory: `rm -rf PLACE/src/pages/`.
4. Run `npm run dev` and verify the app starts.
5. Navigate to at least 3 routes (`/`, `/login`, `/dashboard`) to confirm no routing errors.

## Verification Checklist
- [ ] `PLACE/src/pages/` directory does not exist.
- [ ] `npm run dev` starts without routing warnings or errors.
- [ ] All App Router routes remain functional.
- [ ] No files in `src/app/` were modified.

## Common Mistakes / Footguns
- ⚠️ Double-check the directory is truly empty. If it contains any files (e.g., `_app.tsx`, `_document.tsx`), STOP and report — that changes the scope.
- ⚠️ Do NOT delete `src/app/` — that's the REAL router directory.
- ⚠️ If Next.js emits a warning about "no pages found", that's expected behavior BEFORE deletion since it was empty; confirm it goes away after deletion.
```

---

### ✅ S4 — Remove Hardcoded Supabase Project Ref from `package.json`

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. The `package.json` contains a `deploy:function` script with a hardcoded Supabase project reference.

## Step Metadata
- **Step ID:** S4
- **Step Name:** Remove Hardcoded Supabase Project Ref from `package.json`
- **Category:** Security / Infra
- **Phase:** A — Stabilization

## Exact Scope
Replace the hardcoded project reference in the `deploy:function` script with an environment variable reference (`$SUPABASE_PROJECT_REF`). **DO NOT** modify any other scripts.

## Allowed Changes
- Modify the `deploy:function` script in `PLACE/package.json` to use `$SUPABASE_PROJECT_REF` instead of the hardcoded value

## Forbidden Changes
- DO NOT modify any other scripts in `package.json`
- DO NOT change `dependencies` or `devDependencies`
- DO NOT modify any other files
- DO NOT change the `name`, `version`, or any other package.json field

## Atomic Actions
1. Open `PLACE/package.json`.
2. Locate the `deploy:function` script in the `scripts` section.
3. Identify the hardcoded Supabase project reference (looks like a random string identifier, e.g., `abcdefghijklm`).
4. Replace the hardcoded value with `$SUPABASE_PROJECT_REF`.
5. Save the file.
6. Verify the replacement: `grep -n "deploy:function" PLACE/package.json`.
7. Verify no other references remain: `grep -rn "<old-project-ref>" PLACE/package.json`.
8. Add `SUPABASE_PROJECT_REF=<value>` to `PLACE/.env.local` if not already present.

## Verification Checklist
- [ ] `grep -r` for the old project ref in `package.json` returns empty.
- [ ] The `deploy:function` script uses `$SUPABASE_PROJECT_REF` or equivalent.
- [ ] No other scripts in `package.json` were modified.
- [ ] `SUPABASE_PROJECT_REF` is in `.env.local`.
- [ ] `npm run dev` still works (the deploy script isn't invoked during dev).

## Common Mistakes / Footguns
- ⚠️ Do NOT use `%SUPABASE_PROJECT_REF%` (Windows syntax). Use `$SUPABASE_PROJECT_REF` for shell compatibility. If cross-platform is needed, use `cross-env`.
- ⚠️ Do NOT confuse the project ref with the API URL or anon key — they're different values.
- ⚠️ Do NOT modify the logic of the deploy script. Only swap the hardcoded ID for the env var.
```

---

### ✅ S5 — Strip All `console.log` / `console.error` from Production Code

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Production code contains multiple console.log, console.error, and console.warn statements that leak sensitive data to browser DevTools.

## Step Metadata
- **Step ID:** S5
- **Step Name:** Strip All `console.log` / `console.error` from Production Code
- **Category:** Code Quality
- **Phase:** A — Stabilization

## Exact Scope
Remove or replace all `console.log`, `console.error`, `console.warn` statements in `src/` with a no-op or a structured logger stub. **DO NOT** add a logging framework yet (that's Phase D, S28). **DO NOT** touch test files.

## Allowed Changes
- Remove `console.log(...)`, `console.error(...)`, `console.warn(...)` calls from all files under `PLACE/src/`
- Replace with empty lines or remove the entire statement
- Optionally replace with a comment `// TODO: S28 — replace with structured logger`

## Forbidden Changes
- DO NOT add any logging library or dependency
- DO NOT modify files in `__tests__/` or test files (`.test.ts`, `.test.tsx`, `.spec.ts`)
- DO NOT modify files outside `src/`
- DO NOT change any logic, control flow, or error handling behavior
- DO NOT remove `try/catch` blocks — only the console statement inside them

## Atomic Actions
1. Run `grep -rn "console\.\(log\|error\|warn\)" PLACE/src/ --include="*.ts" --include="*.tsx" | grep -v "__tests__" | grep -v ".test."` to list all occurrences.
2. Document the count of occurrences.
3. For each occurrence:
   a. If the `console.*` is the only statement in a `catch` block, replace with `// TODO: S28 — replace with structured logger` to preserve the catch.
   b. If the `console.*` is standalone (not in error path), remove the entire line.
   c. If the `console.*` is in a conditional branch, remove only the console line, not the branch.
4. Save all modified files.
5. Run `npm run dev` and test basic navigation to ensure no runtime errors.
6. Run the grep again to verify zero results.

## Verification Checklist
- [ ] `grep -rn "console\.\(log\|error\|warn\)" PLACE/src/ --include="*.ts" --include="*.tsx" | grep -v "__tests__" | grep -v ".test."` returns zero results.
- [ ] `npm run dev` starts without errors.
- [ ] App runs without runtime errors (navigate to `/`, `/login`, `/dashboard`).
- [ ] No test files were modified.
- [ ] No logic or control flow was changed — only console statements were removed.

## Common Mistakes / Footguns
- ⚠️ Do NOT remove `catch (error) { console.error(error); }` and leave an empty catch. Replace the console line with a comment or a no-op, keeping the catch block.
- ⚠️ Do NOT use `// eslint-disable` to suppress instead of removing.
- ⚠️ Do NOT remove `console` statements inside `__tests__` or test files. Those are out of scope.
- ⚠️ If a `console.error` is the only observable side effect in an error handler, preserve the catch block structure.
```

---

### ✅ S6 — Implement Auth-Guarding Middleware

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. The existing `src/middleware.ts` is a no-op that just calls `NextResponse.next()`. Auth is handled via Supabase Auth with `@supabase/ssr`. The app has two user roles: `creator` and `connector`.

## Step Metadata
- **Step ID:** S6
- **Step Name:** Implement Auth-Guarding Middleware
- **Category:** Security
- **Phase:** A — Stabilization
- **Depends on:** S1

## Exact Scope
Rewrite `src/middleware.ts` to: (1) create a Supabase SSR client using `@supabase/ssr`, (2) verify the session on every request, (3) redirect unauthenticated users hitting protected routes (`/dashboard`, `/jobs/create`, `/messages`, `/notifications`, `/profile`, `/creator/*`, `/connector/*`) to `/login`, (4) allow public routes (`/`, `/login`, `/signup`, `/auth/callback`, `/jobs` browse-only). **DO NOT** change any page-level `useAuth()` checks yet.

## Allowed Changes
- Rewrite `PLACE/src/middleware.ts`
- Add/update `config.matcher` export in `middleware.ts`

## Forbidden Changes
- DO NOT modify any page files or components
- DO NOT modify `useAuth.ts` or any hooks
- DO NOT add new dependencies (use already-installed `@supabase/ssr`)
- DO NOT implement role-based route guarding (e.g., creator-only vs connector-only) — only authenticated vs. unauthenticated
- DO NOT modify `next.config.js` or `next.config.mjs`

## Atomic Actions
1. Open `PLACE/src/middleware.ts`.
2. Delete the existing no-op content.
3. Import `createServerClient` from `@supabase/ssr` and `NextResponse` from `next/server`.
4. Define the list of public route prefixes:
   ```
   const publicRoutes = ['/', '/login', '/signup', '/auth/callback', '/jobs']
   ```
   Note: `/jobs` (browse) is public. `/jobs/create` is protected.
5. Implement the middleware function:
   a. Create the Supabase SSR client using request cookies.
   b. Call `supabase.auth.getUser()` to verify the session.
   c. Determine if the current path is public:
      - Exact match on `/`, `/login`, `/signup`
      - Prefix match on `/auth/callback`
      - Exact match on `/jobs` (NOT `/jobs/create` or `/jobs/[id]/edit`)
      - Allow static files and Next.js internals (`/_next`, `/favicon.ico`, etc.)
   d. If the user is NOT authenticated AND the route is NOT public, redirect to `/login`.
   e. If the user IS authenticated AND hits `/login` or `/signup`, redirect to `/dashboard`.
   f. Otherwise, call `NextResponse.next()`.
6. Export the `config.matcher` to exclude static assets:
   ```
   export const config = {
     matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)']
   }
   ```
7. Save the file.
8. Test unauthenticated access to `/dashboard` — expect redirect to `/login`.
9. Test authenticated access to `/dashboard` — expect normal rendering.
10. Test unauthenticated access to `/jobs` — expect normal rendering.

## Verification Checklist
- [ ] Unauthenticated request to `/dashboard` returns a `307` redirect to `/login`.
- [ ] Unauthenticated request to `/jobs/create` returns a `307` redirect to `/login`.
- [ ] Unauthenticated request to `/creator/my-jobs` returns a `307` redirect to `/login`.
- [ ] Authenticated request to `/dashboard` proceeds normally.
- [ ] Unauthenticated request to `/` renders the landing page.
- [ ] Unauthenticated request to `/jobs` renders the browse page.
- [ ] Unauthenticated request to `/login` renders the login page.
- [ ] Authenticated request to `/login` redirects to `/dashboard`.
- [ ] No page-level components were modified.

## Common Mistakes / Footguns
- ⚠️ Do NOT use `getSession()` — it reads from cookies and can be spoofed. Use `getUser()` which validates with the Supabase Auth server.
- ⚠️ Do NOT block `/auth/callback` — it handles OAuth and magic link redirects. Blocking it breaks the entire auth flow.
- ⚠️ Be careful with `/jobs` vs `/jobs/create`. The browse page is public; the create page is protected. Use exact path matching, not prefix matching, for `/jobs`.
- ⚠️ The `config.matcher` must exclude `_next/static` and `_next/image` to avoid blocking Next.js internals.
- ⚠️ Do NOT forget to update cookies in the response — `@supabase/ssr` requires cookie forwarding for session refresh.
```

---

### ✅ S7 — Consolidate `dashboard_temp` into `dashboard`

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Critical dashboard components (Sidebar, CreatorDashboard, ConnectorDashboard) live in `src/components/dashboard_temp/` instead of `src/components/dashboard/`. This is a leftover from incomplete refactoring.

## Step Metadata
- **Step ID:** S7
- **Step Name:** Consolidate `dashboard_temp` into `dashboard`
- **Category:** Frontend
- **Phase:** A — Stabilization
- **Depends on:** S3

## Exact Scope
Move all components from `src/components/dashboard_temp/` into `src/components/dashboard/`. Update all imports across the codebase. Delete `src/components/dashboard_temp/`. **DO NOT** refactor component internals — this is a pure file-move operation.

## Allowed Changes
- Move files from `PLACE/src/components/dashboard_temp/` to `PLACE/src/components/dashboard/`
- Update import paths in ALL files that reference `dashboard_temp`
- Delete `PLACE/src/components/dashboard_temp/` after move
- If a file with the same name exists in both directories, the `dashboard_temp` version takes precedence (it's newer)

## Forbidden Changes
- DO NOT modify component logic, props, state, or rendering
- DO NOT rename components
- DO NOT change styling
- DO NOT refactor or restructure component internals
- DO NOT add new components
- DO NOT modify components in other directories

## Atomic Actions
1. List all files in `PLACE/src/components/dashboard_temp/`: `ls -la PLACE/src/components/dashboard_temp/`.
2. List all files in `PLACE/src/components/dashboard/`: `ls -la PLACE/src/components/dashboard/`.
3. Identify any filename collisions between the two directories.
4. For each file in `dashboard_temp/`:
   a. If no collision, move (copy then delete) to `dashboard/`.
   b. If collision exists, compare the two files. Keep the `dashboard_temp/` version (it's the active one referenced by imports). Back up the `dashboard/` version with a `.bak` extension if needed.
5. Find all import references to `dashboard_temp`:
   ```
   grep -rn "dashboard_temp" PLACE/src/ --include="*.ts" --include="*.tsx"
   ```
6. Replace each `dashboard_temp` reference with `dashboard` in import paths.
7. Delete `PLACE/src/components/dashboard_temp/` directory.
8. Run `npm run build` to verify all imports resolve.

## Verification Checklist
- [ ] `PLACE/src/components/dashboard_temp/` directory does not exist.
- [ ] All files that were in `dashboard_temp/` now exist in `PLACE/src/components/dashboard/`.
- [ ] `grep -rn "dashboard_temp" PLACE/src/` returns zero results.
- [ ] `npm run build` succeeds with zero import errors.
- [ ] Dashboard renders correctly for both creator and connector roles.

## Common Mistakes / Footguns
- ⚠️ Do NOT use `git mv` if you want to track the move — but do NOT change file contents during the move.
- ⚠️ Watch for barrel exports (`index.ts`) in either directory that might need updating.
- ⚠️ Some imports may use relative paths (`../dashboard_temp/Sidebar`) — update these carefully.
- ⚠️ Do NOT delete the `dashboard_temp` directory before all imports are updated — the build will fail.
- ⚠️ Verify both creator AND connector dashboard views after the move.
```

---

## Phase B — Data Integrity

> **Goal:** Align the database schema with application types, consolidate migrations, and generate type-safe bindings.

---

### ✅ S8 — Align `job_status` DB Enum with Application Types

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase (PostgreSQL) B2B marketplace application. The codebase is in PLACE/. The `job_status` PostgreSQL enum currently has 4 values (`open`, `in_progress`, `completed`, `cancelled`), but the TypeScript types define 8 values. The application writes statuses like `assigned` and `active` which don't exist in the DB enum, causing runtime crashes.

## Step Metadata
- **Step ID:** S8
- **Step Name:** Align `job_status` DB Enum with Application Types
- **Category:** DB
- **Phase:** B — Data Integrity

## Exact Scope
Alter the `job_status` PostgreSQL enum to include all 8 values used by the application: `draft`, `open`, `active`, `paused`, `assigned`, `in_progress`, `completed`, `cancelled`. Write this as a single new migration. **DO NOT** remove existing values. **DO NOT** modify TypeScript types (they are already correct).

## Allowed Changes
- Create a NEW migration file in `PLACE/supabase/migrations/`

## Forbidden Changes
- DO NOT remove any existing enum values
- DO NOT modify TypeScript type files
- DO NOT modify any application code
- DO NOT alter any tables, columns, indexes, or other DB objects
- DO NOT modify existing migration files
- DO NOT change RLS policies

## Atomic Actions
1. Create a new migration file: `PLACE/supabase/migrations/<next_sequence>_align_job_status_enum.sql`.
2. Write SQL to add the missing enum values. PostgreSQL requires adding values one at a time:
   ```sql
   -- Add missing values to job_status enum
   ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'draft';
   ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'active';
   ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'paused';
   ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'assigned';
   ```
   Note: `open`, `in_progress`, `completed`, `cancelled` already exist — do not re-add.
3. Save the migration file.
4. Apply the migration against the database (or via `supabase db push`).
5. Verify: run `SELECT unnest(enum_range(NULL::job_status));` and confirm all 8 values appear.

## Verification Checklist
- [ ] `SELECT unnest(enum_range(NULL::job_status))` returns exactly 8 values: `draft`, `open`, `active`, `paused`, `assigned`, `in_progress`, `completed`, `cancelled`.
- [ ] Existing rows with `open`, `in_progress`, `completed`, `cancelled` statuses are unaffected.
- [ ] No TypeScript files were modified.
- [ ] No existing migration files were modified.
- [ ] Migration file exists in `PLACE/supabase/migrations/`.

## Common Mistakes / Footguns
- ⚠️ `ALTER TYPE ... ADD VALUE` cannot run inside a transaction in PostgreSQL. If using Supabase CLI, this should be fine — but if running manually, ensure you're not in a transaction block.
- ⚠️ Use `IF NOT EXISTS` to make the migration idempotent.
- ⚠️ Do NOT try to reorder enum values — PostgreSQL enums are ordered by creation time. If order matters, a more complex migration (create new type, alter column, drop old type) is needed — but that is OUT OF SCOPE for this step.
- ⚠️ Do NOT drop and recreate the enum — that would break existing rows.
```

---

### ✅ S9 — Fix `applicationService.ts` Status Writes

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Step S8 expanded the `job_status` enum to include `draft`, `open`, `active`, `paused`, `assigned`, `in_progress`, `completed`, `cancelled`. Now we need to audit the service layer for any status string literals that might still be wrong.

## Step Metadata
- **Step ID:** S9
- **Step Name:** Fix `applicationService.ts` Status Writes
- **Category:** Backend
- **Phase:** B — Data Integrity
- **Depends on:** S8

## Exact Scope
Audit `src/services/applicationService.ts` for any status value written to the DB that doesn't exist in the (now-expanded) `job_status` enum. Ensure the state machine transitions in `applicationService.ts` and `applicationStatusService.ts` reference only valid enum values. **DO NOT** change the state machine logic — only fix string literals.

## Allowed Changes
- Fix status string literals in `PLACE/src/services/applicationService.ts`
- Fix status string literals in `PLACE/src/services/applicationStatusService.ts`

## Forbidden Changes
- DO NOT change state machine transition logic (which states lead to which)
- DO NOT add new transitions or remove existing ones
- DO NOT modify function signatures or return types
- DO NOT modify any other files
- DO NOT add new imports or dependencies

## Atomic Actions
1. Open `PLACE/src/services/applicationService.ts`.
2. Search for all string literals that look like status values: `grep -n "status" PLACE/src/services/applicationService.ts`.
3. For each status literal found, verify it is one of: `draft`, `open`, `active`, `paused`, `assigned`, `in_progress`, `completed`, `cancelled`.
4. If any status literal does NOT match the enum, correct the spelling/value.
5. Repeat steps 1–4 for `PLACE/src/services/applicationStatusService.ts`.
6. Run `npx tsc --noEmit` to check for type errors.

## Verification Checklist
- [ ] Every status string literal in `applicationService.ts` is a valid member of the `job_status` enum.
- [ ] Every status string literal in `applicationStatusService.ts` is a valid member of the `job_status` enum.
- [ ] `npx tsc --noEmit` passes with no type errors related to status values.
- [ ] No state machine transition logic was altered.
- [ ] No other files were modified.

## Common Mistakes / Footguns
- ⚠️ Watch for camelCase vs. snake_case discrepancies (e.g., `inProgress` vs. `in_progress`). The DB enum uses `in_progress` (snake_case).
- ⚠️ Do NOT change the ORDER of transitions — only fix the string values.
- ⚠️ Some status checks may use comparison operators (`===`). Ensure the comparison string matches the enum value exactly.
- ⚠️ Do NOT confuse `application` status with `job` status if they're separate concepts in the codebase.
```

---

### ✅ S10 — Fix `jobStatusService.ts` Enum References

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Step S8 aligned the DB enum. This step fixes the `jobStatusService.ts` to use the correct enum values.

## Step Metadata
- **Step ID:** S10
- **Step Name:** Fix `jobStatusService.ts` Enum References
- **Category:** Backend
- **Phase:** B — Data Integrity
- **Depends on:** S8

## Exact Scope
Same pattern as S9 but for `src/services/jobStatusService.ts`. Ensure all status transitions and comparisons use valid enum values. **DO NOT** alter transition logic.

## Allowed Changes
- Fix status string literals in `PLACE/src/services/jobStatusService.ts`

## Forbidden Changes
- DO NOT change state machine transition logic
- DO NOT add or remove status transitions
- DO NOT modify function signatures
- DO NOT modify any other files
- DO NOT cast status values to `any`

## Atomic Actions
1. Open `PLACE/src/services/jobStatusService.ts`.
2. List every status string literal: `grep -n "status\|draft\|open\|active\|paused\|assigned\|in_progress\|completed\|cancelled" PLACE/src/services/jobStatusService.ts`.
3. For each status literal, verify it is one of: `draft`, `open`, `active`, `paused`, `assigned`, `in_progress`, `completed`, `cancelled`.
4. Fix any mismatched values.
5. Run `npx tsc --noEmit` to verify compilation.

## Verification Checklist
- [ ] All status string literals in `jobStatusService.ts` match the DB enum.
- [ ] No `any` casts on status fields.
- [ ] `npx tsc --noEmit` compiles clean (no status-related errors).
- [ ] No transition logic was altered.
- [ ] No other files were modified.

## Common Mistakes / Footguns
- ⚠️ The file is ~13KB. Read the ENTIRE file before making changes.
- ⚠️ Watch for status values used in switch/case statements — all cases must match enum values.
- ⚠️ Do NOT add a `default` case to swallow unknown statuses — that hides bugs.
- ⚠️ If the file uses a `Record<status, ...>` mapping, ensure all keys are valid enum members.
```

---

### ✅ S11 — Fix Runtime Bug in Jobs Page

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. The jobs browse page (`src/app/jobs/page.tsx`) has two bugs: (1) references `skills.map(...)` but the variable is `jobSkills`, (2) uses `useMemo` without importing it. Both cause runtime crashes.

## Step Metadata
- **Step ID:** S11
- **Step Name:** Fix Runtime Bug in Jobs Page (`skills` → `jobSkills` + Missing Import)
- **Category:** Frontend
- **Phase:** B — Data Integrity
- **BLOCKER STEP** — blocks S16

## Exact Scope
In `src/app/jobs/page.tsx`: (1) Replace `skills.map(...)` on line ~194 with `jobSkills.map(...)`, (2) Add the missing `useMemo` import from React. **DO NOT** refactor the page beyond these two fixes.

## Allowed Changes
- Fix the variable name `skills` → `jobSkills` in `PLACE/src/app/jobs/page.tsx`
- Add `useMemo` to the React import statement in the same file

## Forbidden Changes
- DO NOT refactor the page layout, styling, or component structure
- DO NOT change any other variable names
- DO NOT modify any other files
- DO NOT add new components or imports (other than `useMemo`)
- DO NOT change data fetching logic

## Atomic Actions
1. Open `PLACE/src/app/jobs/page.tsx`.
2. Find the React import statement (likely line 1–5). Add `useMemo` to the import:
   - Before: `import { useState, useEffect } from 'react'` (or similar)
   - After: `import { useState, useEffect, useMemo } from 'react'`
3. Find the line with `skills.map(...)` (around line 194).
4. Replace `skills.map(` with `jobSkills.map(`.
5. Verify there are no other references to an undefined `skills` variable (vs. `jobSkills`).
6. Save the file.
7. Run `npm run dev` and navigate to `/jobs`.

## Verification Checklist
- [ ] Jobs browse page renders without runtime crashes.
- [ ] Skills filter displays correctly.
- [ ] No console errors related to `skills` or `useMemo`.
- [ ] `useMemo` is imported from React.
- [ ] No other changes were made to the page.

## Common Mistakes / Footguns
- ⚠️ There might be MULTIPLE references to `skills` that should be `jobSkills`. Search the entire file: `grep -n "skills" PLACE/src/app/jobs/page.tsx` and fix only the ones that reference the wrong variable.
- ⚠️ Do NOT rename `jobSkills` to `skills` — the variable `jobSkills` is the correct one.
- ⚠️ Ensure `useMemo` is added to existing React import, not as a separate import line.
- ⚠️ If `useMemo` is already imported, skip that fix.
```

---

### ✅ S12 — Consolidate Migration History

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase (PostgreSQL) B2B marketplace application. The codebase is in PLACE/. The `supabase/migrations/` directory has 21 migration files with inconsistent naming: sequential numbering (00001–00006), timestamp-based (20240321...), placeholder (YYYYMMDD...), and descriptive names. This makes rollbacks impossible and new dev setup unreliable.

## Step Metadata
- **Step ID:** S12
- **Step Name:** Consolidate Migration History
- **Category:** DB / Infra
- **Phase:** B — Data Integrity

## Exact Scope
Audit all 21 migration files. Create a single `consolidated_baseline.sql` that represents the current desired schema state. Archive old migrations into a `_legacy/` subfolder. Add the consolidated file as the new `00001` migration. **DO NOT** change any schema — this is a format-only operation. **DO NOT** run this against production until verified on a branch.

## Allowed Changes
- Create `PLACE/supabase/migrations/_legacy/` directory
- Move existing migration files into `_legacy/`
- Create a new consolidated migration file in `PLACE/supabase/migrations/`
- Reference `PLACE/consolidated_migration.sql` as a source

## Forbidden Changes
- DO NOT change the database schema in any way
- DO NOT add, remove, or modify tables, columns, indexes, enums, or policies
- DO NOT modify application code
- DO NOT run the consolidated migration against the production database directly
- DO NOT delete the original migration files (archive only)

## Atomic Actions
1. List all existing migrations: `ls -la PLACE/supabase/migrations/`.
2. Read `PLACE/consolidated_migration.sql` if it exists — this is the reference schema.
3. Create `PLACE/supabase/migrations/_legacy/` directory.
4. Move all existing migration files into `_legacy/`: `mv PLACE/supabase/migrations/*.sql PLACE/supabase/migrations/_legacy/`.
5. Create a new consolidated migration: `PLACE/supabase/migrations/00001_consolidated_baseline.sql`.
6. The consolidated migration must include (in order):
   a. All enum type definitions (`user_role`, `job_status` with all 8 values from S8, `experience_level`, `video_length`)
   b. All table definitions (`users`, `jobs`, `job_skills`, `skills`, `job_attachments`, `messages`, `reviews`, `notifications`, `user_skills`)
   c. All triggers and trigger functions
   d. All RLS policies
   e. All indexes
7. Include the S8 enum alignment (all 8 `job_status` values) in the baseline.
8. Verify by diffing the consolidated schema against a `pg_dump --schema-only` of the current database.
9. Test on a Supabase branch (if available) — NOT production.

## Verification Checklist
- [ ] All original migrations are in `PLACE/supabase/migrations/_legacy/`.
- [ ] `PLACE/supabase/migrations/00001_consolidated_baseline.sql` exists.
- [ ] Running the consolidated migration on a fresh DB produces a schema identical to current production (verified via schema diff).
- [ ] No schema objects (tables, enums, functions, policies) are missing or added.
- [ ] No application code was modified.

## Common Mistakes / Footguns
- ⚠️ Do NOT delete the original migrations — only move them to `_legacy/`. They're the audit trail.
- ⚠️ Ensure `CREATE TYPE` statements use `IF NOT EXISTS` (or run before table creation) to avoid errors on subsequent runs.
- ⚠️ The migration must be idempotent if possible. Use `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, etc.
- ⚠️ Do NOT run against production without verifying on a branch first.
- ⚠️ The Supabase CLI looks for `.sql` files in `migrations/` (not in subdirectories). Files in `_legacy/` will be ignored automatically.
```

---

### ✅ S13 — Generate Supabase TypeScript Types

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. The DB enum was aligned in S8, and status literals were fixed in S9/S10. Now we need to regenerate TypeScript types from the live schema so the code matches the database.

## Step Metadata
- **Step ID:** S13
- **Step Name:** Generate Supabase TypeScript Types
- **Category:** Backend
- **Phase:** B — Data Integrity
- **Depends on:** S9, S10

## Exact Scope
Run `supabase gen types typescript` to generate type definitions from the live schema. Replace `src/types/supabase.ts` with the generated output. **DO NOT** manually edit the generated types.

## Allowed Changes
- Overwrite `PLACE/src/types/supabase.ts` with auto-generated types

## Forbidden Changes
- DO NOT manually edit the generated types file
- DO NOT modify any other type files
- DO NOT modify application code in this step
- DO NOT change the database schema
- DO NOT cherry-pick or filter generated types

## Atomic Actions
1. Ensure the Supabase CLI is installed: `supabase --version`.
2. Ensure you're linked to the correct project: `supabase link --project-ref $SUPABASE_PROJECT_REF` (if not already linked).
3. Run the type generation command:
   ```
   supabase gen types typescript --linked > PLACE/src/types/supabase.ts
   ```
4. Open `PLACE/src/types/supabase.ts` and verify:
   a. The `job_status` enum includes all 8 values.
   b. All tables (`users`, `jobs`, `job_skills`, `skills`, etc.) are represented.
   c. The file has no syntax errors.
5. Run `npx tsc --noEmit` to check for type errors introduced by the new types.
6. Document any new type errors for the next step (S14).

## Verification Checklist
- [ ] `PLACE/src/types/supabase.ts` contains auto-generated types matching the current DB schema.
- [ ] `job_status` enum in the generated types includes: `draft`, `open`, `active`, `paused`, `assigned`, `in_progress`, `completed`, `cancelled`.
- [ ] Import of `supabase.ts` in `applicationService.ts` resolves without errors.
- [ ] Import of `supabase.ts` in `jobService.ts` resolves without errors.
- [ ] The file was NOT manually edited after generation.

## Common Mistakes / Footguns
- ⚠️ Do NOT manually add or remove types. The file is auto-generated and should be treated as read-only.
- ⚠️ If `supabase gen types` fails, ensure the project is linked (`supabase link`) and the access token in `.env.local` is valid (from S1).
- ⚠️ The generated types may cause new `tsc` errors in service files that used `any`. That's expected and addressed in S14.
- ⚠️ Do NOT import `Database` type with a custom name — use the default export shape from the generated file.
```

---

### ✅ S14 — Eliminate `any` Types in Service Layer

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Types were regenerated in S13. The service and hooks layers are riddled with `any` type annotations that bypass TypeScript's safety guarantees.

## Step Metadata
- **Step ID:** S14
- **Step Name:** Eliminate `any` Types in Service Layer
- **Category:** Code Quality
- **Phase:** B — Data Integrity
- **Depends on:** S13

## Exact Scope
Replace all `any` type annotations in `src/services/*.ts` and `src/hooks/*.ts` with proper types from the generated `supabase.ts` (S13). Focus on: `supabase: any` parameters, `filters: any`, untyped `.rpc()` returns. **DO NOT** change runtime behavior.

## Allowed Changes
- Replace `any` types with proper types in `PLACE/src/services/*.ts`
- Replace `any` types with proper types in `PLACE/src/hooks/*.ts`
- Add imports from `PLACE/src/types/supabase.ts` as needed
- Add local interface/type definitions if the generated types don't cover a specific shape

## Forbidden Changes
- DO NOT change runtime behavior (logic, control flow, API calls)
- DO NOT refactor function structure
- DO NOT modify files outside `services/` and `hooks/`
- DO NOT change function return values
- DO NOT modify the generated `supabase.ts`

## Atomic Actions
1. Enumerate all `any` usages: `grep -rn ": any" PLACE/src/services/ PLACE/src/hooks/`.
2. For each occurrence, determine the correct type:
   a. `supabase: any` → `SupabaseClient<Database>` (import from `@supabase/supabase-js` and `types/supabase`)
   b. `filters: any` → Create an interface with the actual filter properties used in the function
   c. `data: any` from `.rpc()` calls → Use the return type from the generated types
   d. `.select()` results → Use the Row types from generated types
   e. Function parameters without types → Infer from usage
3. Replace each `any` with the correct type.
4. Run `npx tsc --noEmit` after each file to catch cascading errors early.
5. Final check: `grep -rn ": any" PLACE/src/services/ PLACE/src/hooks/` returns zero results.

## Verification Checklist
- [ ] `grep -rn ": any" PLACE/src/services/ PLACE/src/hooks/` returns zero results.
- [ ] `npm run build` passes with `strict: true` in tsconfig.
- [ ] No runtime behavior changes (same API calls, same responses, same error handling).
- [ ] No files outside `services/` and `hooks/` were modified.

## Common Mistakes / Footguns
- ⚠️ Do NOT replace `any` with `unknown` as a lazy fix — use the actual type.
- ⚠️ Some Supabase query builders return complex generic types. Use `Awaited<ReturnType<...>>` if needed.
- ⚠️ If a function genuinely needs to accept multiple types, use a union type, not `any`.
- ⚠️ Do NOT modify `supabase.ts` (auto-generated). Create local types in the service file or a shared types file if needed.
- ⚠️ Watch for implicit `any` from untyped destructuring patterns.
```

---

## Phase C — Core Features

> **Goal:** Unify the API surface, wire up stub services, and deliver partially-implemented features to completion.

---

### ✅ S15 — Unify API Surface: Deprecate Redundant Next.js API Routes

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. The app has a dual API surface: some operations use Next.js API routes (`/api/*`), others use Supabase Edge Functions directly. This causes confusion, race conditions, and inconsistent validation.

## Step Metadata
- **Step ID:** S15
- **Step Name:** Unify API Surface: Deprecate Redundant Next.js API Routes
- **Category:** Backend
- **Phase:** C — Core Features
- **Depends on:** S6

## Exact Scope
Audit `src/app/api/` routes vs. Supabase Edge Functions for overlap. For each duplicate (e.g., `api/assign-job` vs. `assign-job` edge function), determine the canonical source (prefer Edge Functions for DB operations). Redirect or remove the redundant route. **DO NOT** create new endpoints.

## Allowed Changes
- Remove redundant API route files from `PLACE/src/app/api/`
- Update frontend code to call the canonical endpoint instead of the removed one
- Create `PLACE/docs/API_SURFACE.md` documenting all endpoints

## Forbidden Changes
- DO NOT create new API endpoints or Edge Functions
- DO NOT change the business logic of any endpoint
- DO NOT modify Edge Functions
- DO NOT change database queries (only which endpoint the frontend calls)
- DO NOT remove an API route that has NO Edge Function equivalent

## Atomic Actions
1. List all Next.js API routes: `find PLACE/src/app/api/ -name "route.ts" -o -name "route.js"`.
2. List all Edge Functions: `ls PLACE/supabase/functions/`.
3. Create a comparison matrix: for each operation, note if it exists as an API route, Edge Function, or both.
4. For each duplicate:
   a. Determine the canonical source (prefer Edge Functions for DB ops).
   b. Find all frontend code calling the redundant route: `grep -rn "/api/<route-name>" PLACE/src/`.
   c. Update the frontend to call the Edge Function instead.
   d. Delete the redundant API route.
5. Create `PLACE/docs/API_SURFACE.md` with a table of every endpoint:
   | Operation | Endpoint | Type | Method | Notes |
6. Verify all operations still work after the migration.

## Verification Checklist
- [ ] Each operation has exactly one API endpoint (no duplicates).
- [ ] No two routes perform the same DB mutation.
- [ ] `PLACE/docs/API_SURFACE.md` exists and lists every endpoint with method and purpose.
- [ ] All frontend code calls the canonical endpoint.
- [ ] No new endpoints were created.
- [ ] Existing functionality is preserved.

## Common Mistakes / Footguns
- ⚠️ Before removing an API route, verify the Edge Function handles the SAME auth context. Next.js API routes may use session cookies differently than Edge Functions (which use JWT Bearer tokens).
- ⚠️ Some API routes may add server-side logic (e.g., sending notifications) that the Edge Function doesn't. In that case, the API route is NOT redundant — keep it.
- ⚠️ Do NOT remove API routes that are NOT duplicated by Edge Functions.
- ⚠️ Frontend fetch calls may need header changes (e.g., adding `Authorization: Bearer <token>`) when switching from API routes to Edge Functions.
```

---

### ✅ S16 — Implement `jobService.ts` (Replace Stubs)

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. The `jobService.ts` has `getJobs()` and `createJob()` functions that return placeholder/stub data instead of real Supabase queries. The jobs page crash was fixed in S11, and types were generated in S13.

## Step Metadata
- **Step ID:** S16
- **Step Name:** Implement `jobService.ts` (Replace Stubs)
- **Category:** Backend
- **Phase:** C — Core Features
- **Depends on:** S11, S13
- **BLOCKER STEP** — blocks S22, S23, S32

## Exact Scope
Replace placeholder returns in `src/services/jobService.ts` with real Supabase queries for `getJobs()` and `createJob()`. Use the Supabase SSR server client (`utils/supabase/server`). Add proper error handling and type safety using generated types (S13). **DO NOT** add new methods beyond `getJobs` and `createJob`.

## Allowed Changes
- Rewrite `PLACE/src/services/jobService.ts` function bodies (not signatures)
- Import types from `PLACE/src/types/supabase.ts`
- Import Supabase server client from `PLACE/src/utils/supabase/server.ts`

## Forbidden Changes
- DO NOT add new methods to the service
- DO NOT modify the Supabase client utility
- DO NOT modify the database schema
- DO NOT change type definitions
- DO NOT modify frontend components (those consume these functions and should work without changes)

## Atomic Actions
1. Open `PLACE/src/services/jobService.ts`.
2. Identify the current function signatures for `getJobs()` and `createJob()`.
3. Replace `getJobs()` implementation:
   a. Create a Supabase server client.
   b. Query the `jobs` table with a join on `job_skills` and `skills`.
   c. Apply any filters passed as parameters.
   d. Return typed results with proper error handling.
   e. Include `users` join for creator info if the existing return type expects it.
4. Replace `createJob()` implementation:
   a. Create a Supabase server client.
   b. Insert into the `jobs` table.
   c. If skills are provided, insert into `job_skills` junction table.
   d. Return the created job with proper error handling.
5. Ensure all return types match the expected interface (check what the frontend expects).
6. Run `npx tsc --noEmit` to verify type safety.
7. Run `npm run dev` and test `/jobs` page and job creation form.

## Verification Checklist
- [ ] `getJobs()` returns real job data from the database, not placeholders.
- [ ] `getJobs()` includes skills joined from `job_skills`/`skills` tables.
- [ ] `createJob()` inserts a row into the `jobs` table and returns the created job.
- [ ] Both functions handle errors gracefully (try/catch with typed error responses).
- [ ] Both functions use the Supabase SSR server client.
- [ ] No `any` types in the implementations.
- [ ] No new methods were added.
- [ ] `/jobs` page displays real data from the database.

## Common Mistakes / Footguns
- ⚠️ Use `createServerClient` from `@supabase/ssr`, NOT the browser client. Server components/API routes need the server client.
- ⚠️ The `getJobs()` function likely needs to handle filters (status, skills, budget range). Check the existing parameter interface before implementing.
- ⚠️ When joining `job_skills`, use Supabase's `select('*, job_skills(skill_id, skills(name))')` syntax.
- ⚠️ Do NOT return raw Supabase responses — transform them to match the existing return type interface.
- ⚠️ Ensure `createJob()` wraps the insert in a try/catch and returns meaningful error messages.
```

---

### ✅ S17 — Wire `update-user-profile` Edge Function to Frontend

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. An `update-user-profile` Supabase Edge Function exists but the frontend profile form may not be connected to it.

## Step Metadata
- **Step ID:** S17
- **Step Name:** Wire `update-user-profile` Edge Function to Frontend
- **Category:** Frontend / Backend
- **Phase:** C — Core Features

## Exact Scope
In `src/components/Profile/` (or equivalent profile page), connect the profile form submission to the `update-user-profile` edge function. Ensure the form sends the correct payload shape. Handle success/error states in the UI. **DO NOT** redesign the profile UI.

## Allowed Changes
- Modify profile form component(s) to call the `update-user-profile` edge function
- Add success/error toast notifications on form submission
- Fix payload shape to match what the edge function expects

## Forbidden Changes
- DO NOT redesign the profile page layout or styling
- DO NOT modify the `update-user-profile` edge function
- DO NOT add new profile fields that don't exist in the database
- DO NOT modify the database schema
- DO NOT create new components

## Atomic Actions
1. Read the `update-user-profile` edge function to understand its expected payload shape: `cat PLACE/supabase/functions/update-user-profile/index.ts`.
2. Find the profile form component(s): `find PLACE/src -name "*profile*" -o -name "*Profile*" | grep -i component`.
3. Identify the current form submission handler.
4. Update the submission handler to:
   a. Call the edge function via `supabase.functions.invoke('update-user-profile', { body: payload })`.
   b. Include the auth token in the request.
   c. Send the payload in the shape expected by the edge function.
5. Add success handling: display a toast/notification on successful update.
6. Add error handling: display validation errors inline or as a toast.
7. Test the full flow: edit display name → save → verify DB update.

## Verification Checklist
- [ ] User can update their display name through the UI and it persists in the DB.
- [ ] User can update their bio and it persists.
- [ ] User can update their skills and they persist.
- [ ] Success toast appears on save.
- [ ] Validation errors surface in the form (e.g., empty display name).
- [ ] Profile UI layout/design was NOT changed.
- [ ] Edge function was NOT modified.

## Common Mistakes / Footguns
- ⚠️ The edge function expects a Bearer token in the `Authorization` header. If using `supabase.functions.invoke()`, this is handled automatically.
- ⚠️ Check if the edge function expects `user_id` in the body or extracts it from the JWT. Do NOT send `user_id` if the function reads it from the token.
- ⚠️ Do NOT confuse `auth.users` fields (email, password) with the custom `users` table fields (display_name, bio, skills). This step only edits the custom table.
- ⚠️ Handle 404 (user not found) and 403 (unauthorized) responses from the edge function.
```

---

### ✅ S18 — Implement Real-Time Messaging (Supabase Realtime)

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Messaging components exist (`ChatWindow.tsx`, `ConversationList.tsx`) but have no real-time subscriptions. Messages table exists in the database with RLS policies.

## Step Metadata
- **Step ID:** S18
- **Step Name:** Implement Real-Time Messaging (Supabase Realtime)
- **Category:** Frontend / Backend
- **Phase:** C — Core Features

## Exact Scope
In `src/components/Messaging/ChatWindow.tsx` and `ConversationList.tsx`: (1) Subscribe to `messages` table changes via Supabase Realtime, (2) implement message sending via direct insert or edge function, (3) display messages in real-time without page refresh. **DO NOT** build read receipts, typing indicators, or file sharing.

## Allowed Changes
- Modify `PLACE/src/components/Messaging/ChatWindow.tsx`
- Modify `PLACE/src/components/Messaging/ConversationList.tsx`
- Add Supabase Realtime subscription logic
- Add message send logic (insert to `messages` table)

## Forbidden Changes
- DO NOT build read receipts
- DO NOT build typing indicators
- DO NOT build file sharing or media attachments
- DO NOT modify the messages database table schema
- DO NOT modify RLS policies
- DO NOT redesign the messaging UI layout

## Atomic Actions
1. Open `PLACE/src/components/Messaging/ChatWindow.tsx`.
2. Add a Supabase Realtime subscription to the `messages` table:
   ```typescript
   supabase.channel('messages')
     .on('postgres_changes', {
       event: 'INSERT',
       schema: 'public',
       table: 'messages',
       filter: `job_id=eq.${jobId}` // or conversation-based filter
     }, (payload) => {
       // Append new message to state
     })
     .subscribe()
   ```
3. Implement the message send function:
   a. Insert into the `messages` table via Supabase client.
   b. Clear the input field on success.
   c. Display error toast on failure.
4. Add cleanup for the subscription in a `useEffect` cleanup function.
5. Open `PLACE/src/components/Messaging/ConversationList.tsx`.
6. Add a subscription for latest message updates in conversation list.
7. Display the latest message preview for each conversation.
8. Test with two authenticated users exchanging messages.

## Verification Checklist
- [ ] Two authenticated users can exchange text messages in real-time.
- [ ] Messages appear in the chat window without page refresh.
- [ ] Messages persist across page reloads.
- [ ] ConversationList shows the latest message preview.
- [ ] Subscription cleans up on component unmount (no memory leaks).
- [ ] No read receipts, typing indicators, or file sharing was implemented.

## Common Mistakes / Footguns
- ⚠️ Always unsubscribe from Realtime channels in the `useEffect` cleanup. Failing to do so causes memory leaks and duplicate messages.
- ⚠️ The Realtime filter must match the user's current conversation. Otherwise, they'll receive ALL messages in the system.
- ⚠️ RLS policies on `messages` must allow the current user to read/write. If messages aren't appearing, check RLS first.
- ⚠️ Supabase Realtime uses WebSockets. Ensure the Supabase URL in env supports WebSocket connections.
- ⚠️ Append new messages to the END of the list and auto-scroll to bottom.
```

---

### ✅ S19 — Build Notifications UI with Real-Time Push

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. `Notifications.tsx` and `NotificationsPanel.tsx` components exist but lack real-time subscriptions. A `notifications` table exists with RLS policies. The backend `notificationService.ts` is functional.

## Step Metadata
- **Step ID:** S19
- **Step Name:** Build Notifications UI with Real-Time Push
- **Category:** Frontend
- **Phase:** C — Core Features

## Exact Scope
Wire `src/components/Notifications.tsx` and `NotificationsPanel.tsx` to: (1) fetch existing notifications from the `notifications` table, (2) subscribe to new notifications via Supabase Realtime, (3) display a badge count on the nav icon, (4) mark notifications as read on click. **DO NOT** implement email or push notifications.

## Allowed Changes
- Modify `PLACE/src/components/Notifications.tsx`
- Modify `PLACE/src/components/NotificationsPanel.tsx`
- Modify navbar/sidebar component to add badge count (in `PLACE/src/components/Navbar.tsx` or `PLACE/src/components/dashboard/Sidebar.tsx`)

## Forbidden Changes
- DO NOT implement email notifications
- DO NOT implement browser push notifications
- DO NOT modify the `notifications` database table
- DO NOT modify `notificationService.ts` backend logic
- DO NOT create new components (modify existing ones only)

## Atomic Actions
1. Open `PLACE/src/components/Notifications.tsx`.
2. Add a fetch on component mount to get existing notifications:
   ```typescript
   const { data } = await supabase
     .from('notifications')
     .select('*')
     .eq('user_id', userId)
     .order('created_at', { ascending: false })
   ```
3. Add a Supabase Realtime subscription for new notifications:
   ```typescript
   supabase.channel('user-notifications')
     .on('postgres_changes', {
       event: 'INSERT',
       schema: 'public',
       table: 'notifications',
       filter: `user_id=eq.${userId}`
     }, (payload) => { /* prepend to list */ })
     .subscribe()
   ```
4. Calculate unread count: `notifications.filter(n => !n.read).length`.
5. Open the navbar/sidebar component. Add a badge showing the unread count on the notifications icon.
6. Open `PLACE/src/components/NotificationsPanel.tsx`.
7. Implement "mark as read" on notification click:
   ```typescript
   await supabase.from('notifications')
     .update({ read: true })
     .eq('id', notificationId)
   ```
8. Add navigation to the relevant resource when a notification is clicked.
9. Clean up subscriptions on unmount.

## Verification Checklist
- [ ] Existing notifications load on component mount.
- [ ] New notifications appear without page refresh (via Realtime).
- [ ] Badge count on nav icon reflects the unread count.
- [ ] Clicking a notification marks it as read.
- [ ] Clicking a notification navigates to the relevant resource (job, application, etc.).
- [ ] No email or browser push notifications were implemented.
- [ ] Subscriptions clean up on unmount.

## Common Mistakes / Footguns
- ⚠️ The Realtime filter should match `user_id`, not `id`. Filter by the recipient user.
- ⚠️ Do NOT fetch ALL notifications — use a reasonable limit (e.g., 50 most recent).
- ⚠️ The badge count should update in real-time (reactively), not just on page load.
- ⚠️ Ensure the `read` column exists in the `notifications` table before implementing mark-as-read. If it doesn't, STOP and report.
- ⚠️ Handle the empty state (no notifications) gracefully.
```

---

### ✅ S20 — Build Review System UI

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. A `reviews` table exists with RLS policies, a `manage-reviews` edge function exists, but there is no UI for submitting or viewing reviews.

## Step Metadata
- **Step ID:** S20
- **Step Name:** Build Review System UI
- **Category:** Frontend
- **Phase:** C — Core Features

## Exact Scope
Create a review submission form and review display component. Connect to the `manage-reviews` edge function. Display reviews on the job detail page and user profile. **DO NOT** build review moderation or dispute flows.

## Allowed Changes
- Create `PLACE/src/components/Reviews/` directory with new components
- Modify `PLACE/src/app/jobs/[id]/page.tsx` to display reviews
- Connect to the `manage-reviews` edge function

## Forbidden Changes
- DO NOT build review moderation or admin tools
- DO NOT build review dispute flows
- DO NOT modify the `reviews` database table schema
- DO NOT modify the `manage-reviews` edge function
- DO NOT modify RLS policies

## Atomic Actions
1. Read the `manage-reviews` edge function: `cat PLACE/supabase/functions/manage-reviews/index.ts`.
2. Understand the expected payload shape and response format.
3. Create `PLACE/src/components/Reviews/ReviewForm.tsx`:
   a. Star rating input (1–5 stars, clickable).
   b. Text review input (textarea).
   c. Submit button that calls the edge function.
   d. Success/error handling with toasts.
4. Create `PLACE/src/components/Reviews/ReviewList.tsx`:
   a. Fetch reviews for a given job or user.
   b. Display star rating, review text, reviewer name, and date.
   c. Show average rating.
5. Create `PLACE/src/components/Reviews/ReviewCard.tsx`:
   a. Individual review card with star display, text, and metadata.
6. Integrate into `PLACE/src/app/jobs/[id]/page.tsx`:
   a. Add `ReviewList` below the job details.
   b. Add `ReviewForm` for completed jobs (conditional render based on job status).
7. Verify that reviews appear after submission.

## Verification Checklist
- [ ] After job completion, the creator can submit a star rating + text review.
- [ ] Reviews display on the job detail page.
- [ ] Star ratings render visually (not just numbers).
- [ ] User's average rating updates after review submission.
- [ ] ReviewForm only appears for completed jobs.
- [ ] No moderation or dispute features were built.

## Common Mistakes / Footguns
- ⚠️ Only show the review form for jobs with `status === 'completed'`. Do NOT allow reviews on active or draft jobs.
- ⚠️ A user should only be able to review once per job. Check for existing reviews before showing the form.
- ⚠️ Use existing UI primitives from `components/ui/` (e.g., `Button`, `Textarea`, `Card`) — do NOT build from scratch.
- ⚠️ The edge function may require `job_id`, `reviewee_id`, `rating`, and `text` in the body. Verify against the function source.
```

---

### ✅ S21 — Implement File Upload (Supabase Storage)

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase (Storage, PostgreSQL) B2B marketplace application. The codebase is in PLACE/. A `job_attachments` table exists but no upload flow is implemented. There is no Supabase Storage bucket configured for job attachments.

## Step Metadata
- **Step ID:** S21
- **Step Name:** Implement File Upload (Supabase Storage)
- **Category:** Backend / Frontend
- **Phase:** C — Core Features

## Exact Scope
(1) Create a Supabase Storage bucket for job attachments, (2) add upload flow to the job creation form, (3) store file references in `job_attachments` table, (4) display download links on the job detail page. **DO NOT** implement image preview, video processing, or portfolio uploads.

## Allowed Changes
- Create a Supabase Storage bucket (via dashboard or migration)
- Modify `PLACE/src/app/jobs/create/` to add file upload
- Modify `PLACE/src/app/jobs/[id]/page.tsx` to display download links
- Insert file references into `job_attachments` table

## Forbidden Changes
- DO NOT implement image preview or thumbnails
- DO NOT implement video processing
- DO NOT implement portfolio uploads
- DO NOT modify the `job_attachments` table schema (unless missing)
- DO NOT change the job creation flow logic beyond adding file attachments

## Atomic Actions
1. Create a Supabase Storage bucket named `job-attachments`:
   a. Via Supabase dashboard: Storage → New bucket.
   b. Set max file size to 50MB.
   c. Allowed MIME types: `application/pdf`, `image/png`, `image/jpeg`, `video/mp4`.
   d. Set RLS: authenticated users can upload; file owners and job participants can download.
2. Add an RLS policy for the storage bucket.
3. Open `PLACE/src/app/jobs/create/` (the job creation form).
4. Add a file input component:
   a. Drag-and-drop or click-to-upload area.
   b. Show file name, size, and remove button for each selected file.
   c. Accept PDF, PNG, JPEG, MP4 up to 50MB.
5. On form submit:
   a. Upload each file to `job-attachments/{job_id}/{filename}` path.
   b. Insert a row into `job_attachments` table for each file (job_id, file_name, file_path, file_type, file_size).
6. Open `PLACE/src/app/jobs/[id]/page.tsx`.
7. Fetch attachments for the job: `supabase.from('job_attachments').select('*').eq('job_id', id)`.
8. Display download links for each attachment.
9. Generate signed URLs for download: `supabase.storage.from('job-attachments').createSignedUrl(path, 3600)`.

## Verification Checklist
- [ ] Creator can upload files (PDF, PNG, MP4 up to 50MB) during job creation.
- [ ] Files are stored in Supabase Storage `job-attachments` bucket.
- [ ] `job_attachments` table has a row for each uploaded file.
- [ ] Job detail page shows download links for all attachments.
- [ ] Download links work (signed URLs).
- [ ] No image preview, video processing, or portfolio uploads were implemented.

## Common Mistakes / Footguns
- ⚠️ Supabase Storage file paths are case-sensitive. Use consistent casing.
- ⚠️ Upload the file AFTER the job is created (you need the `job_id` for the file path). Handle this in the submit flow.
- ⚠️ Signed URLs expire. Set a reasonable expiration (e.g., 1 hour) and regenerate on page load.
- ⚠️ Do NOT store the file contents in the database — only metadata (name, path, type, size).
- ⚠️ RLS on Storage buckets is separate from table RLS. Configure both.
```

---

### ✅ S22 — Wire Creator Sub-Routes

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Shell pages exist under `src/app/creator/` (my-jobs, my-earnings, my-profile, settings) but contain placeholder content.

## Step Metadata
- **Step ID:** S22
- **Step Name:** Wire Creator Sub-Routes (`my-jobs`, `my-profile`, `settings`)
- **Category:** Frontend
- **Phase:** C — Core Features
- **Depends on:** S16, S17

## Exact Scope
Populate the shell pages under `src/app/creator/` with functional content: (1) `my-jobs/` — list creator's posted jobs with status filters, (2) `my-profile/` — link to the profile edit form (S17), (3) `settings/` — basic account settings (email, password change stub). Skip `my-earnings/` (requires payments). **DO NOT** build new backend endpoints — use existing services.

## Allowed Changes
- Modify `PLACE/src/app/creator/my-jobs/page.tsx`
- Modify `PLACE/src/app/creator/my-profile/page.tsx`
- Modify `PLACE/src/app/creator/settings/page.tsx`

## Forbidden Changes
- DO NOT build the `my-earnings` page (requires payment system)
- DO NOT create new API endpoints or Edge Functions
- DO NOT modify existing services
- DO NOT modify the database schema

## Atomic Actions
1. Open `PLACE/src/app/creator/my-jobs/page.tsx`.
2. Implement:
   a. Fetch jobs where `creator_id` matches the current user.
   b. Display as a list/table with columns: title, status, budget, deadline, applications count.
   c. Add status filter tabs (All, Draft, Open, Active, Completed, Cancelled).
   d. Link each job to its detail page.
3. Open `PLACE/src/app/creator/my-profile/page.tsx`.
4. Implement:
   a. Display current profile info (name, bio, skills, avatar).
   b. Route to the profile edit form (built in S17).
5. Open `PLACE/src/app/creator/settings/page.tsx`.
6. Implement:
   a. Display current email.
   b. Add a password change form (calls `supabase.auth.updateUser({ password })`).
   c. Handle success/error states.
7. Test each sub-route via sidebar navigation.

## Verification Checklist
- [ ] `/creator/my-jobs` renders the creator's posted jobs from the database.
- [ ] Status filter tabs work correctly.
- [ ] `/creator/my-profile` displays profile data and links to edit.
- [ ] `/creator/settings` shows account settings with working password change.
- [ ] No "coming soon" placeholders remain on implemented pages.
- [ ] Sidebar navigation resolves to each page.
- [ ] No new backend endpoints were created.

## Common Mistakes / Footguns
- ⚠️ Use the currently authenticated user's ID to filter jobs. Do NOT show other creators' jobs.
- ⚠️ For password change, use `supabase.auth.updateUser()` — NOT a custom endpoint.
- ⚠️ Use existing UI components (`Card`, `Badge`, `Tabs`, `Button`) from `components/ui/`.
- ⚠️ Leave `my-earnings` as-is (placeholder or stub). Do NOT implement it.
```

---

### ✅ S23 — Wire Connector Sub-Routes

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Shell pages exist under `src/app/connector/` (applications, dashboard, profile) but contain placeholder content.

## Step Metadata
- **Step ID:** S23
- **Step Name:** Wire Connector Sub-Routes (`applications`, `dashboard`, `profile`)
- **Category:** Frontend
- **Phase:** C — Core Features
- **Depends on:** S16, S17

## Exact Scope
Same pattern as S22 but for `src/app/connector/`. (1) `applications/` — list connector's submitted applications with status, (2) `dashboard/` — summary stats (jobs applied, active assignments), (3) `profile/` — link to profile edit. **DO NOT** build new backend endpoints.

## Allowed Changes
- Modify `PLACE/src/app/connector/applications/page.tsx`
- Modify `PLACE/src/app/connector/dashboard/page.tsx`
- Modify `PLACE/src/app/connector/profile/page.tsx`

## Forbidden Changes
- DO NOT create new API endpoints or Edge Functions
- DO NOT modify existing services
- DO NOT modify the database schema
- DO NOT modify creator sub-routes

## Atomic Actions
1. Open `PLACE/src/app/connector/applications/page.tsx`.
2. Implement:
   a. Fetch applications where the applicant matches the current user.
   b. Display as a list with columns: job title, status, applied date, budget.
   c. Add status filter tabs (All, Pending, Accepted, Rejected).
   d. Link each application to the job detail page.
3. Open `PLACE/src/app/connector/dashboard/page.tsx`.
4. Implement:
   a. Summary stats: total applications, active assignments, completed jobs.
   b. Recent activity list.
   c. Use Supabase queries to aggregate data.
5. Open `PLACE/src/app/connector/profile/page.tsx`.
6. Implement:
   a. Display profile info (name, bio, skills, rating).
   b. Route to profile edit form (S17).
7. Test each sub-route via sidebar navigation.

## Verification Checklist
- [ ] `/connector/applications` lists the connector's applications with real data.
- [ ] Status filter tabs work correctly.
- [ ] `/connector/dashboard` shows summary statistics from real data.
- [ ] `/connector/profile` displays profile data and links to edit.
- [ ] Sidebar navigation resolves to each page.
- [ ] No new backend endpoints were created.

## Common Mistakes / Footguns
- ⚠️ Filter applications by the current user — do NOT show all applications in the system.
- ⚠️ The connector application status may be separate from the `job_status` enum. Check which field/table tracks application status.
- ⚠️ Use existing UI components from `components/ui/`.
- ⚠️ Handle the empty state gracefully (new connector with no applications).
```

---

### ✅ S24 — Implement Password Reset Flow

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase Auth B2B marketplace application. The codebase is in PLACE/. There is no password reset flow. Users who forget their password are locked out.

## Step Metadata
- **Step ID:** S24
- **Step Name:** Implement Password Reset Flow
- **Category:** Security / Frontend
- **Phase:** C — Core Features

## Exact Scope
(1) Create a `/forgot-password` page with email input, (2) call `supabase.auth.resetPasswordForEmail()`, (3) create a `/reset-password` page that handles the callback and calls `supabase.auth.updateUser()`. **DO NOT** implement MFA or password policy.

## Allowed Changes
- Create `PLACE/src/app/forgot-password/page.tsx` (new)
- Create `PLACE/src/app/reset-password/page.tsx` (new)
- Modify `PLACE/src/app/auth/callback/route.ts` to handle `type=recovery`
- Add "Forgot password?" link on the login page

## Forbidden Changes
- DO NOT implement MFA
- DO NOT implement password strength requirements beyond basic length check
- DO NOT modify Supabase Auth configuration
- DO NOT modify the middleware (public routes already handled in S6)
- DO NOT modify the existing signup or login logic

## Atomic Actions
1. Create `PLACE/src/app/forgot-password/page.tsx`:
   a. Email input field with validation.
   b. Submit button that calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: '<app-url>/auth/callback?type=recovery' })`.
   c. Success message: "Check your email for a password reset link."
   d. Error handling for invalid email or rate limit.
2. Update `PLACE/src/app/auth/callback/route.ts`:
   a. Check for `type=recovery` in the URL parameters.
   b. Exchange the code for a session.
   c. Redirect to `/reset-password`.
3. Create `PLACE/src/app/reset-password/page.tsx`:
   a. New password input + confirm password input.
   b. Basic validation (minimum 6 characters, passwords match).
   c. Submit button that calls `supabase.auth.updateUser({ password: newPassword })`.
   d. On success, redirect to `/login` with a success message.
   e. Error handling.
4. Add a "Forgot password?" link on the login page (`PLACE/src/app/login/page.tsx`), linking to `/forgot-password`.
5. Update middleware's public routes to include `/forgot-password` and `/reset-password` (if not already handled by S6's pattern).
6. Test the full flow end-to-end.

## Verification Checklist
- [ ] User enters email on `/forgot-password` → receives reset email.
- [ ] User clicks reset link → lands on `/reset-password` page.
- [ ] User enters new password → password is updated.
- [ ] User can log in with the new password.
- [ ] "Forgot password?" link appears on the login page.
- [ ] Invalid email shows an error message.
- [ ] Password mismatch shows a validation error.
- [ ] No MFA or password policy was implemented.

## Common Mistakes / Footguns
- ⚠️ The `redirectTo` URL must be an allowed redirect URL in Supabase Auth settings. Check the dashboard → Auth → URL Configuration.
- ⚠️ The auth callback must handle `type=recovery` separately from email confirmation (`type=signup`).
- ⚠️ `supabase.auth.updateUser()` only works if the user has an active session (established by the recovery link). If the session is missing, the update will fail.
- ⚠️ Do NOT expose whether an email exists in the system — always show "Check your email" regardless.
- ⚠️ Add `/forgot-password` and `/reset-password` to the middleware's public routes if they're not already covered.
```

---

## Phase D — Hardening

> **Goal:** Add security headers, rate limiting, input validation, logging, and testing to production-grade standards.

---

### ✅ S25 — Add Security Headers

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. The app has no security headers configured (no CSP, no X-Frame-Options, no CORS hardening).

## Step Metadata
- **Step ID:** S25
- **Step Name:** Add Security Headers (CSP, `X-Frame-Options`, etc.)
- **Category:** Security
- **Phase:** D — Hardening

## Exact Scope
Add a `next.config.js` `headers()` function that sets: `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`. **DO NOT** modify application code.

## Allowed Changes
- Modify `PLACE/next.config.js` (or `next.config.mjs`) — add `headers()` export

## Forbidden Changes
- DO NOT modify any application code (components, pages, services)
- DO NOT modify middleware.ts
- DO NOT change Next.js routing configuration
- DO NOT add new dependencies

## Atomic Actions
1. Open `PLACE/next.config.js` (or `next.config.mjs`).
2. Add a `headers()` async function to the config:
   ```javascript
   async headers() {
     return [
       {
         source: '/(.*)',
         headers: [
           { key: 'X-Frame-Options', value: 'DENY' },
           { key: 'X-Content-Type-Options', value: 'nosniff' },
           { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
           { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
           {
             key: 'Content-Security-Policy',
             value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-ancestors 'none';"
           }
         ]
       }
     ]
   }
   ```
3. Note: The CSP must allow:
   - `unsafe-eval` and `unsafe-inline` for Next.js (development mode); tighten for production.
   - `*.supabase.co` for API calls and Realtime WebSockets.
   - `fonts.gstatic.com` for Google Fonts (if used).
4. Run `npm run dev` and verify the app functions normally.
5. Check headers: open DevTools → Network → check response headers.

## Verification Checklist
- [ ] `curl -I http://localhost:3000` returns all five security headers.
- [ ] `X-Frame-Options: DENY` is present.
- [ ] `X-Content-Type-Options: nosniff` is present.
- [ ] `Referrer-Policy: strict-origin-when-cross-origin` is present.
- [ ] `Content-Security-Policy` is present and doesn't break the app.
- [ ] `Permissions-Policy` is present.
- [ ] No application code was modified.
- [ ] The app renders and functions normally with headers applied.

## Common Mistakes / Footguns
- ⚠️ A too-strict CSP will break Next.js. Specifically, Next.js requires `unsafe-eval` in development. Use nonces for production if possible.
- ⚠️ If the app uses external resources (CDNs, analytics, fonts), they must be whitelisted in the CSP `connect-src`, `script-src`, `font-src`, etc.
- ⚠️ `frame-ancestors 'none'` in CSP duplicates `X-Frame-Options: DENY`. Keeping both is fine for defense-in-depth.
- ⚠️ Test Supabase Realtime (WebSocket) after adding CSP. `wss://*.supabase.co` must be in `connect-src`.
```

---

### ✅ S26 — Add Rate Limiting to API Routes

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. No API rate limiting exists. All endpoints are vulnerable to brute-force and DDoS attacks.

## Step Metadata
- **Step ID:** S26
- **Step Name:** Add Rate Limiting to API Routes
- **Category:** Security
- **Phase:** D — Hardening

## Exact Scope
Implement rate limiting on all `src/app/api/` routes using an in-memory store (e.g., `Map` with sliding window) or `@upstash/ratelimit` if Redis is available. Apply: 10 req/min for write endpoints, 60 req/min for read endpoints. **DO NOT** rate-limit Edge Functions (Supabase handles that).

## Allowed Changes
- Create `PLACE/src/lib/rate-limit.ts` (new utility)
- Modify API route handlers in `PLACE/src/app/api/` to add rate limiting
- Optionally add `@upstash/ratelimit` and `@upstash/redis` as dependencies (if Redis is available)

## Forbidden Changes
- DO NOT rate-limit Supabase Edge Functions
- DO NOT modify Edge Functions
- DO NOT modify application page components
- DO NOT change business logic in API routes

## Atomic Actions
1. Create `PLACE/src/lib/rate-limit.ts`:
   a. Implement a sliding window rate limiter using an in-memory `Map`.
   b. Export a `rateLimit(identifier: string, limit: number, windowMs: number)` function.
   c. Return `{ success: boolean, remaining: number, reset: number }`.
2. For each API route in `PLACE/src/app/api/`:
   a. Determine if it's a read (GET) or write (POST/PUT/DELETE) endpoint.
   b. Import the rate limiter.
   c. At the top of the handler, call the rate limiter with the client's IP or user ID.
   d. If rate limited, return `429 Too Many Requests` with `Retry-After` header.
   e. Write endpoints: 10 req/min.
   f. Read endpoints: 60 req/min.
3. Test: send 11 requests to a write endpoint within 60 seconds; the 11th should return 429.

## Verification Checklist
- [ ] `PLACE/src/lib/rate-limit.ts` exists and exports a rate limiter.
- [ ] 11th request within 60 seconds to a write endpoint returns `429 Too Many Requests`.
- [ ] Read endpoints allow 60 req/min before returning `429`.
- [ ] Rate limit resets after the window expires.
- [ ] Edge Functions are NOT rate-limited by this code.
- [ ] `Retry-After` header is set on `429` responses.

## Common Mistakes / Footguns
- ⚠️ In-memory rate limiting resets on server restart. This is acceptable for now; Redis-backed limits are better for production.
- ⚠️ In serverless/edge deployments, each instance has its own `Map`. This weakens the rate limit. Document this limitation.
- ⚠️ Use IP address + route path as the rate limit key, not just IP. Otherwise, a user hitting one route exhausts the limit for all routes.
- ⚠️ Do NOT block legitimate users. If unsure, err on the side of higher limits.
- ⚠️ In Next.js App Router, get the IP from `request.headers.get('x-forwarded-for')` or `request.ip`.
```

---

### ✅ S27 — Enforce Input Validation on All Write Endpoints

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Zod is already a dependency (`zod ^3.25`). Some endpoints accept user input without validation, risking SQL injection, XSS, and data corruption.

## Step Metadata
- **Step ID:** S27
- **Step Name:** Enforce Input Validation on All Write Endpoints
- **Category:** Security / Backend
- **Phase:** D — Hardening

## Exact Scope
Audit every API route and Edge Function that accepts user input. Ensure Zod schemas are applied to request bodies before any DB operation. Create shared Zod schemas in `src/lib/validations/`. **DO NOT** change which fields are accepted — only add validation gates.

## Allowed Changes
- Create `PLACE/src/lib/validations/` directory with Zod schema files
- Modify API route handlers to validate input before processing
- Modify Edge Functions to validate input before processing

## Forbidden Changes
- DO NOT change which fields are accepted or required
- DO NOT modify business logic
- DO NOT change response shapes
- DO NOT add or remove API endpoints
- DO NOT modify the database schema

## Atomic Actions
1. Create `PLACE/src/lib/validations/` directory.
2. For each write endpoint (API routes + Edge Functions), create a Zod schema:
   a. `job.ts` — schema for job creation/update payloads.
   b. `application.ts` — schema for application submissions.
   c. `review.ts` — schema for review submissions.
   d. `profile.ts` — schema for profile updates.
   e. `message.ts` — schema for message sending.
3. For each schema, define:
   a. Required fields with correct types.
   b. String max lengths (prevent overflow).
   c. Sanitization for string fields (strip HTML tags if needed).
   d. Number ranges (e.g., budget > 0, rating 1–5).
4. For each write endpoint:
   a. Parse the request body with the Zod schema.
   b. On validation failure, return `400` with structured error messages: `{ errors: [{ field, message }] }`.
   c. On success, proceed with the validated data.
5. Test with invalid payloads (wrong types, missing fields, XSS strings).

## Verification Checklist
- [ ] Sending an invalid payload to any write endpoint returns `400` with structured error messages.
- [ ] Missing required fields are caught.
- [ ] Wrong field types are caught.
- [ ] XSS payloads in string fields are rejected or sanitized.
- [ ] No invalid data reaches the database.
- [ ] Zod schemas exist in `PLACE/src/lib/validations/`.
- [ ] No business logic was changed.

## Common Mistakes / Footguns
- ⚠️ Use `z.string().trim().max(500)` for text fields — always trim and limit length.
- ⚠️ Do NOT use `z.any()` — that defeats the purpose.
- ⚠️ Validate Edge Function inputs too, not just API routes.
- ⚠️ Return `400`, not `500`, on validation errors. `500` implies server failure.
- ⚠️ Do NOT validate GET request query parameters in this step unless they're used for mutations.
```

---

### ✅ S28 — Add Structured Logging

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. All console.* statements were removed in S5. The application has zero observability.

## Step Metadata
- **Step ID:** S28
- **Step Name:** Add Structured Logging
- **Category:** Infra
- **Phase:** D — Hardening
- **Depends on:** S5

## Exact Scope
Install `pino` (or equivalent). Create a `src/lib/logger.ts` module. Replace the console statement stubs from S5 with structured logger calls (`logger.info`, `logger.error`, `logger.warn`). Add request IDs to API route logs. **DO NOT** add external log shipping (that's Phase E).

## Allowed Changes
- Add `pino` as a dependency
- Create `PLACE/src/lib/logger.ts` (new)
- Add logger calls in API routes and service files where console.* was removed in S5

## Forbidden Changes
- DO NOT add external log shipping (Datadog, CloudWatch, etc.)
- DO NOT add `console.*` statements
- DO NOT modify business logic
- DO NOT change API route behavior (only add logging)
- DO NOT modify frontend components (client-side logging is out of scope)

## Atomic Actions
1. Install pino: `npm install pino`.
2. Create `PLACE/src/lib/logger.ts`:
   ```typescript
   import pino from 'pino'
   
   export const logger = pino({
     level: process.env.LOG_LEVEL || 'info',
     ...(process.env.NODE_ENV === 'development' && {
       transport: { target: 'pino-pretty' }
     })
   })
   ```
3. Optionally install pino-pretty for dev: `npm install -D pino-pretty`.
4. For each API route handler:
   a. Import `logger` from `src/lib/logger`.
   b. Generate a request ID: `crypto.randomUUID()`.
   c. Log at the start: `logger.info({ requestId, method, path }, 'Request received')`.
   d. Log at the end: `logger.info({ requestId, statusCode, durationMs }, 'Request completed')`.
   e. Log errors in catch blocks: `logger.error({ requestId, error }, 'Request failed')`.
5. For service files where `// TODO: S28` comments exist (from S5):
   a. Replace the TODO comment with appropriate logger calls.
6. Verify no `console.*` statements exist in `src/`.

## Verification Checklist
- [ ] `PLACE/src/lib/logger.ts` exists and exports a pino logger.
- [ ] All API routes log request method, path, status code, and duration as structured JSON.
- [ ] Error logs include stack traces.
- [ ] Request IDs are present in all log entries for a given request.
- [ ] `grep -rn "console\.\(log\|error\|warn\)" PLACE/src/` returns zero results.
- [ ] No external log shipping was configured.
- [ ] `npm run dev` works; logs appear in the terminal as structured JSON (or pretty-printed in dev).

## Common Mistakes / Footguns
- ⚠️ Pino is a Node.js library. Do NOT import it in client-side components. Only use in API routes, middleware, and server-side code.
- ⚠️ Do NOT log sensitive data (passwords, tokens, PII). Log request IDs, paths, status codes — not request bodies.
- ⚠️ In Next.js Edge Runtime, pino may not work. If some API routes use Edge Runtime, use a simpler logger for those.
- ⚠️ `pino-pretty` is a dev dependency only. Do NOT include it in production builds.
```

---

### ✅ S29 — Add Unit Tests for Service Layer

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Jest is configured (`jest ^30.0.0`) but there is minimal test coverage. The service layer was typed in S14.

## Step Metadata
- **Step ID:** S29
- **Step Name:** Add Unit Tests for Service Layer
- **Category:** Testing
- **Phase:** D — Hardening
- **Depends on:** S14

## Exact Scope
Write Jest tests for `applicationService.ts`, `jobStatusService.ts`, `jobService.ts`, and `notificationService.ts`. Test state machine transitions, error handling, and edge cases. Mock Supabase client. **DO NOT** write integration or E2E tests yet.

## Allowed Changes
- Create `PLACE/src/services/__tests__/` directory
- Create test files: `applicationService.test.ts`, `jobStatusService.test.ts`, `jobService.test.ts`, `notificationService.test.ts`
- Modify `PLACE/jest.config.js` if needed for path aliases or setup

## Forbidden Changes
- DO NOT write integration or E2E tests
- DO NOT modify source code in `src/services/`
- DO NOT modify `src/hooks/` or components
- DO NOT add E2E frameworks (Playwright, Cypress)
- DO NOT connect to a real database in tests

## Atomic Actions
1. Create `PLACE/src/services/__tests__/` directory.
2. Create a Supabase mock utility: `__tests__/mocks/supabase.ts`.
   a. Mock `createClient`, `.from()`, `.select()`, `.insert()`, `.update()`, `.eq()`, etc.
   b. Make mock chainable (return `this` from each method).
3. Write `applicationService.test.ts`:
   a. Test valid state transitions (e.g., pending → accepted, pending → rejected).
   b. Test invalid transitions (e.g., completed → pending should fail).
   c. Test error handling when Supabase returns an error.
4. Write `jobStatusService.test.ts`:
   a. Test all valid status transitions.
   b. Test invalid transitions are rejected.
   c. Test edge cases (null status, unknown status value).
5. Write `jobService.test.ts`:
   a. Test `getJobs()` returns formatted data.
   b. Test `createJob()` inserts and returns the job.
   c. Test error handling for DB failures.
6. Write `notificationService.test.ts`:
   a. Test notification creation.
   b. Test notification fetching for a user.
7. Run `npm test` and verify all tests pass.
8. Check coverage: `npm test -- --coverage`.

## Verification Checklist
- [ ] At least 80% line coverage on `applicationService.ts`, `jobStatusService.ts`, `jobService.ts`, `notificationService.ts`.
- [ ] All state machine transitions have positive AND negative test cases.
- [ ] Error handling paths are tested.
- [ ] `npm test` passes with zero failures.
- [ ] Tests mock the Supabase client (no real DB connections).
- [ ] No source code was modified.

## Common Mistakes / Footguns
- ⚠️ Mock the Supabase client at the module level, not inside each test. Use `jest.mock()`.
- ⚠️ Test both the happy path AND error paths. If a service catches errors, verify it handles them correctly.
- ⚠️ Do NOT test private implementation details — test the public API of each service.
- ⚠️ If a service has side effects (e.g., sending notifications on status change), mock those and verify they were called.
- ⚠️ Ensure `jest.config.js` handles TypeScript path aliases (e.g., `@/` → `src/`).
```

---

### ✅ S30 — Add Integration Tests for Critical Flows

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Unit tests were added in S29. Now we need integration tests for critical user flows.

## Step Metadata
- **Step ID:** S30
- **Step Name:** Add Integration Tests for Critical Flows
- **Category:** Testing
- **Phase:** D — Hardening
- **Depends on:** S29

## Exact Scope
Write integration tests for: (1) signup → role assignment → dashboard redirect, (2) job creation → browse → application → assignment, (3) middleware auth guard. Use a Supabase test branch or mock. **DO NOT** test messaging or reviews (they're newer and less stable).

## Allowed Changes
- Create `PLACE/src/__tests__/integration/` directory
- Create integration test files
- Modify `PLACE/jest.config.js` if needed

## Forbidden Changes
- DO NOT test messaging or reviews
- DO NOT modify source code
- DO NOT add E2E frameworks
- DO NOT test against production database

## Atomic Actions
1. Create `PLACE/src/__tests__/integration/` directory.
2. Write `auth-flow.test.ts`:
   a. Mock: signup call → role assignment → verify redirect to dashboard.
   b. Verify session is established.
   c. Verify user record is created with correct role.
3. Write `job-flow.test.ts`:
   a. Mock: create job → verify it appears on browse page → submit application → accept application → job status changes.
   b. Test the full lifecycle with mocked DB responses.
4. Write `middleware.test.ts`:
   a. Test: unauthenticated request to protected route → redirect to login.
   b. Test: authenticated request to protected route → allowed.
   c. Test: authenticated request to login → redirect to dashboard.
5. Run all integration tests: `npm test -- --testPathPattern=integration`.
6. Verify all 3 suites pass.

## Verification Checklist
- [ ] 3 integration test suites exist and pass.
- [ ] Auth flow test covers signup → role assignment → redirect.
- [ ] Job flow test covers create → browse → apply → assign.
- [ ] Middleware test covers auth guard behavior.
- [ ] Tests can run in CI without a live Supabase instance.
- [ ] No source code was modified.
- [ ] Messaging and review flows are NOT tested.

## Common Mistakes / Footguns
- ⚠️ Integration tests should mock the DATABASE layer, not the service layer. Test service → DB interaction with mock responses.
- ⚠️ For middleware tests, use Next.js's `NextRequest` / `NextResponse` mocks.
- ⚠️ Do NOT use `fetch()` against a running server — mock at the handler level.
- ⚠️ Ensure test isolation — each test starts with a clean mock state.
```

---

### ✅ S31 — Normalize Currency Handling

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Jobs store budgets as plain DECIMAL with no currency indicator. The UI inconsistently shows `₹` and `$`.

## Step Metadata
- **Step ID:** S31
- **Step Name:** Normalize Currency Handling
- **Category:** Backend / Frontend
- **Phase:** D — Hardening

## Exact Scope
(1) Add a `currency` column to the `jobs` table (default `'INR'`), (2) update `job-management.ts` types, (3) update job creation form to include currency selector, (4) update all budget display components to use a currency formatter. **DO NOT** implement multi-currency conversion.

## Allowed Changes
- Create new migration in `PLACE/supabase/migrations/`
- Modify `PLACE/src/types/job-management.ts`
- Modify `PLACE/src/app/jobs/create/` (add currency selector)
- Modify `PLACE/src/components/JobCard.tsx` (currency display)
- Modify `PLACE/src/app/jobs/[id]/page.tsx` (currency display)

## Forbidden Changes
- DO NOT implement multi-currency conversion
- DO NOT modify existing budget values
- DO NOT add exchange rate logic
- DO NOT modify other tables

## Atomic Actions
1. Create migration: `PLACE/supabase/migrations/<next>_add_currency_column.sql`:
   ```sql
   ALTER TABLE jobs ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'INR';
   ```
2. Apply the migration.
3. Update `PLACE/src/types/job-management.ts`:
   a. Add `currency: string` to the Job type (or equivalent).
4. Create a currency formatter utility:
   ```typescript
   // src/lib/formatCurrency.ts
   export function formatCurrency(amount: number, currency: string = 'INR'): string {
     return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount)
   }
   ```
5. Update the job creation form to include a currency selector (INR default, USD option).
6. Update `JobCard.tsx` to use `formatCurrency()` for budget display.
7. Update `jobs/[id]/page.tsx` to use `formatCurrency()` for budget display.
8. Verify all budget displays show the correct currency symbol.

## Verification Checklist
- [ ] `jobs` table has a `currency` column with default `'INR'`.
- [ ] Existing jobs default to `INR`.
- [ ] New jobs store the selected currency.
- [ ] All budget displays use `formatCurrency()` — no hardcoded `$` or `₹`.
- [ ] Job creation form includes a currency selector.
- [ ] No multi-currency conversion was implemented.

## Common Mistakes / Footguns
- ⚠️ Use `Intl.NumberFormat` for formatting — do NOT hardcode symbols.
- ⚠️ `'INR'` formats as `₹`, `'USD'` formats as `$`. Ensure the locale matches.
- ⚠️ Default to `'INR'` since the app targets the Indian market.
- ⚠️ Do NOT store formatted strings in the DB — store the currency code (`'INR'`, `'USD'`) and the raw number.
```

---

## Phase E — Scale Readiness

> **Goal:** Add caching, pagination, CI/CD, and monitoring so the platform can grow beyond its first 100 users.

---

### ✅ S32 — Add Pagination to Jobs Browse Page

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. The jobs page fetches ALL open jobs with no limit. Performance degrades linearly with job count.

## Step Metadata
- **Step ID:** S32
- **Step Name:** Add Pagination to Jobs Browse Page
- **Category:** Frontend / Backend
- **Phase:** E — Scale Readiness
- **Depends on:** S16

## Exact Scope
Implement cursor-based or offset pagination on `src/app/jobs/page.tsx`. Modify `jobService.getJobs()` to accept `page` and `pageSize` parameters. Add pagination UI (page numbers or "Load More"). **DO NOT** implement infinite scroll.

## Allowed Changes
- Modify `PLACE/src/app/jobs/page.tsx` (add pagination UI)
- Modify `PLACE/src/services/jobService.ts` (add pagination parameters to `getJobs`)

## Forbidden Changes
- DO NOT implement infinite scroll
- DO NOT modify the database schema
- DO NOT modify other pages or services
- DO NOT change the job card component

## Atomic Actions
1. Open `PLACE/src/services/jobService.ts`.
2. Update `getJobs()` to accept `page` and `pageSize` parameters:
   a. Default `pageSize = 20`.
   b. Use Supabase `.range(from, to)` for offset pagination.
   c. Return total count along with the data.
3. Open `PLACE/src/app/jobs/page.tsx`.
4. Add pagination state: `currentPage`, `totalPages`.
5. Fetch jobs with pagination parameters.
6. Add pagination UI below the job list:
   a. Previous / Next buttons.
   b. Page numbers (1, 2, 3, ...).
   c. Total count display ("Showing 1–20 of 150 jobs").
7. Update URL query parameters on page change for shareable links.
8. Test with sample data.

## Verification Checklist
- [ ] Jobs page loads a maximum of 20 jobs per page.
- [ ] Pagination controls appear and navigate between pages.
- [ ] Total count is displayed.
- [ ] Previous button is disabled on page 1.
- [ ] Next button is disabled on the last page.
- [ ] URL updates with page number on navigation.
- [ ] No infinite scroll was implemented.

## Common Mistakes / Footguns
- ⚠️ Supabase `.range(from, to)` is inclusive on both ends. `range(0, 19)` returns 20 items.
- ⚠️ To get total count, use `.select('*', { count: 'exact' })` — this returns the count without fetching all rows.
- ⚠️ Handle the edge case where filters change — reset to page 1.
- ⚠️ Use `searchParams` from the URL for page state — this makes pages bookmarkable.
```

---

### ✅ S33 — Add Client-Side Caching with React Query

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. Every page load hits the database directly. There is no caching layer.

## Step Metadata
- **Step ID:** S33
- **Step Name:** Add Client-Side Caching with React Query (TanStack Query)
- **Category:** Frontend
- **Phase:** E — Scale Readiness
- **Depends on:** S32

## Exact Scope
Install `@tanstack/react-query`. Wrap the app in `QueryClientProvider`. Convert the top 3 data-fetching patterns (jobs list, dashboard stats, user profile) to `useQuery` hooks with stale-while-revalidate. **DO NOT** refactor all data fetching — start with the highest-traffic pages.

## Allowed Changes
- Add `@tanstack/react-query` as a dependency
- Modify `PLACE/src/app/layout.tsx` (add `QueryClientProvider`)
- Modify `PLACE/src/app/jobs/page.tsx` (use `useQuery`)
- Modify `PLACE/src/app/dashboard/page.tsx` (use `useQuery`)
- Create query hooks in `PLACE/src/hooks/` (e.g., `useJobs.ts`, `useDashboard.ts`, `useProfile.ts`)

## Forbidden Changes
- DO NOT refactor all data fetching across the app
- DO NOT modify more than 3 pages
- DO NOT modify backend services
- DO NOT add React Query DevTools to production (dev only)
- DO NOT change the Supabase client configuration

## Atomic Actions
1. Install: `npm install @tanstack/react-query`.
2. Optionally install devtools: `npm install -D @tanstack/react-query-devtools`.
3. Create a QueryClient provider component:
   ```
   PLACE/src/components/providers/QueryProvider.tsx
   ```
4. Wrap the app in `layout.tsx` with `QueryProvider`.
5. Create `PLACE/src/hooks/useJobs.ts`:
   a. Use `useQuery` with key `['jobs', filters, page]`.
   b. Set `staleTime: 30_000` (30 seconds).
   c. Fetch from `jobService.getJobs()` or equivalent client-side function.
6. Update `PLACE/src/app/jobs/page.tsx` to use the `useJobs` hook.
7. Create `PLACE/src/hooks/useDashboard.ts` for dashboard stats.
8. Update `PLACE/src/app/dashboard/page.tsx` to use `useDashboard`.
9. Create `PLACE/src/hooks/useProfile.ts` for user profile.
10. Verify: navigate away from jobs page and back — data should load from cache instantly.

## Verification Checklist
- [ ] `@tanstack/react-query` is installed and in `package.json`.
- [ ] `QueryClientProvider` wraps the app in `layout.tsx`.
- [ ] Jobs page does not re-fetch on back-navigation (loads from cache).
- [ ] Dashboard stats are cached for 30 seconds.
- [ ] React Query DevTools show cache hits (dev only).
- [ ] Only 3 pages were converted (jobs, dashboard, profile).
- [ ] No backend services were modified.

## Common Mistakes / Footguns
- ⚠️ `QueryClientProvider` must be a Client Component (`'use client'`). Create a separate provider wrapper.
- ⚠️ Set appropriate `staleTime` — 0 means always refetch; too high means stale data. 30 seconds is a good default.
- ⚠️ Query keys must include all variables that affect the query (filters, page number, user ID).
- ⚠️ Do NOT wrap Server Components with React Query — it's for client-side caching only.
- ⚠️ If the page uses Server Components for initial data, pass the data as `initialData` to `useQuery` for instant display.
```

---

### ✅ S34 — Set Up CI/CD Pipeline (GitHub Actions)

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase B2B marketplace application. The codebase is in PLACE/. There is no CI/CD pipeline. Deployments are manual.

## Step Metadata
- **Step ID:** S34
- **Step Name:** Set Up CI/CD Pipeline (GitHub Actions)
- **Category:** Infra
- **Phase:** E — Scale Readiness
- **Depends on:** S30

## Exact Scope
Create `.github/workflows/ci.yml` with: (1) lint (`eslint`), (2) type check (`tsc --noEmit`), (3) unit tests (`npm test`), (4) build (`npm run build`). Add a deploy workflow for Vercel (or equivalent) on `main` branch push. **DO NOT** set up staging environments or Supabase migration automation yet.

## Allowed Changes
- Create `PLACE/.github/workflows/ci.yml` (new)
- Create `PLACE/.github/workflows/deploy.yml` (new)

## Forbidden Changes
- DO NOT set up staging environments
- DO NOT automate Supabase migrations in CI
- DO NOT modify application code
- DO NOT modify `package.json` scripts (use existing ones)
- DO NOT add new dependencies to the application

## Atomic Actions
1. Create `PLACE/.github/workflows/ci.yml`:
   ```yaml
   name: CI
   on:
     pull_request:
       branches: [main]
     push:
       branches: [main]
   
   jobs:
     ci:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: '20'
             cache: 'npm'
         - run: npm ci
         - name: Lint
           run: npx eslint src/ --ext .ts,.tsx
         - name: Type Check
           run: npx tsc --noEmit
         - name: Unit Tests
           run: npm test
         - name: Build
           run: npm run build
   ```
2. Create `PLACE/.github/workflows/deploy.yml`:
   ```yaml
   name: Deploy
   on:
     push:
       branches: [main]
   
   jobs:
     deploy:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - name: Deploy to Vercel
           uses: amondnet/vercel-action@v25
           with:
             vercel-token: ${{ secrets.VERCEL_TOKEN }}
             vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
             vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
             vercel-args: '--prod'
   ```
   (Adjust for actual deployment target.)
3. Add required secrets documentation in a comment or README section.
4. Push a test commit to verify CI runs.

## Verification Checklist
- [ ] `PLACE/.github/workflows/ci.yml` exists.
- [ ] `PLACE/.github/workflows/deploy.yml` exists.
- [ ] CI pipeline runs lint → type check → tests → build in sequence.
- [ ] Failing CI blocks PR merge (branch protection should be configured separately).
- [ ] Deploy triggers on `main` push.
- [ ] Pipeline runs in under 5 minutes.
- [ ] No application code was modified.
- [ ] No staging environments or migration automation was set up.

## Common Mistakes / Footguns
- ⚠️ Use `npm ci` (not `npm install`) in CI for deterministic installs.
- ⚠️ Ensure `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` are set as repository secrets.
- ⚠️ If ESLint is not configured, the lint step will fail. Verify `eslint` config exists before running.
- ⚠️ The build step needs environment variables. Add them as GitHub secrets or use a `.env.example` with dummy values.
- ⚠️ Do NOT include `.env.local` values in the workflow file. Use `${{ secrets.* }}` for all sensitive values.
```

---

### ✅ S35 — Decompose `useAuth` Hook

```prompt
## Context
You are working on "Creative Connect", a Next.js 14 (App Router) + Supabase Auth B2B marketplace application. The codebase is in PLACE/. The `useAuth.ts` hook is 337 lines and handles sign-in, sign-up, sign-out, role assignment, session management, and localStorage corruption detection — a massive Single Responsibility violation.

## Step Metadata
- **Step ID:** S35
- **Step Name:** Decompose `useAuth` Hook
- **Category:** Frontend
- **Phase:** E — Scale Readiness
- **Depends on:** S14

## Exact Scope
Break `src/hooks/useAuth.ts` (337 lines) into focused hooks: `useSession.ts` (session management), `useSignIn.ts`, `useSignUp.ts`, `useSignOut.ts`, `useRoleAssignment.ts`. Export a barrel `useAuth.ts` that re-exports for backward compatibility. **DO NOT** change any auth behavior.

## Allowed Changes
- Create `PLACE/src/hooks/auth/` directory
- Create `useSession.ts`, `useSignIn.ts`, `useSignUp.ts`, `useSignOut.ts`, `useRoleAssignment.ts` in `auth/`
- Refactor `PLACE/src/hooks/useAuth.ts` into a barrel re-export

## Forbidden Changes
- DO NOT change any auth behavior (same inputs → same outputs)
- DO NOT change function signatures
- DO NOT modify the Supabase client
- DO NOT rename exported members
- DO NOT merge or change other hooks
- DO NOT modify consuming components

## Atomic Actions
1. Create `PLACE/src/hooks/auth/` directory.
2. Read `PLACE/src/hooks/useAuth.ts` thoroughly. Map each section to a sub-hook:
   a. Session initialization, `onAuthStateChange`, and session accessors → `useSession.ts`
   b. Sign-in logic → `useSignIn.ts`
   c. Sign-up logic → `useSignUp.ts`
   d. Sign-out logic → `useSignOut.ts`
   e. Role assignment logic (edge function call, localStorage checks) → `useRoleAssignment.ts`
3. Create each sub-hook:
   a. Move the relevant code from `useAuth.ts` into the sub-hook.
   b. Each sub-hook should accept necessary dependencies (e.g., supabase client) and return focused state/functions.
   c. Each sub-hook should be under 80 lines.
4. Refactor `PLACE/src/hooks/useAuth.ts`:
   a. Import from all sub-hooks.
   b. Compose them into a single `useAuth()` return value that matches the CURRENT interface exactly.
   c. The file should be under 50 lines.
5. Verify ALL existing imports of `useAuth` continue to work without changes.
6. Run `npm run build` to verify no import errors.
7. Test auth flows: sign in, sign up, sign out, role assignment.

## Verification Checklist
- [ ] `PLACE/src/hooks/auth/` directory exists with 5 sub-hooks.
- [ ] `useAuth.ts` is under 50 lines (barrel export).
- [ ] Each sub-hook is under 80 lines.
- [ ] All existing imports of `useAuth` continue to work without modifications.
- [ ] No auth behavior changes (sign-in, sign-up, sign-out, role assignment all work).
- [ ] `npm run build` succeeds.
- [ ] Tests pass (if auth-related tests exist from S29/S30).

## Common Mistakes / Footguns
- ⚠️ The barrel `useAuth.ts` must return the EXACT same interface. If it returned `{ user, signIn, signUp, signOut, role, loading }`, the new version must too.
- ⚠️ Shared state (e.g., `user`, `session`) may be needed by multiple sub-hooks. Use the session hook as the source of truth and pass its output to other hooks.
- ⚠️ Do NOT introduce React Context in this step — just compose hooks in the barrel file.
- ⚠️ The localStorage corruption detection logic should go into `useSession.ts` or `useRoleAssignment.ts` — determine which based on where it's used.
- ⚠️ Do NOT change the hook call site — consumers should still use `const { ... } = useAuth()`.
```

---

## Global Rules for All Agents

> These rules apply to EVERY step, without exception.

1. **Do not skip steps.** Execute in strict order S1 → S35.
2. **Do not reorder steps.** Dependencies exist between them.
3. **Do not touch files not listed in the current step.** If you see a bug elsewhere, log it — do not fix it.
4. **Do not refactor beyond scope.** "While we're here" changes are forbidden.
5. **Do not combine steps.** One agent = one step = one concern.
6. **Stop execution if a blocker step fails.** Do not attempt downstream steps.
7. **Do not add features.** Each step is a recovery action, not a feature request.
8. **Do not change architecture.** Use the existing patterns (Next.js App Router, Supabase, etc.).
9. **Verify before marking complete.** Every step has a verification checklist — all items must pass.
10. **Log anomalies.** If something unexpected is found during a step, document it and continue — do not investigate unless it blocks the current step.

---

## Dependency Notes

### Critical Path (Must be Sequential)

```
S1 → S2 → S6 → S15
S8 → S9 → S13 → S14 → S29 → S30 → S34
S8 → S10 → S13
S11 → S16 → S22, S23, S32 → S33
S5 → S28
S14 → S35
```

### Parallelizable Steps

The following steps can run in parallel if multiple agents are available:

- **S3, S4, S5** can run in parallel (no dependencies between them).
- **S9, S10** can run in parallel (both depend on S8 only).
- **S18, S19, S20, S21** can run in parallel within Phase C.
- **S25, S26, S27** can run in parallel within Phase D.
- **S22, S23** can run in parallel (same dependency set).

### Red Blocker Steps

| Step | What it Blocks |
|------|----------------|
| **S1** | S2, S6, all downstream auth steps |
| **S6** | S15 (API unification) |
| **S8** | S9, S10, S13 (entire data integrity chain) |
| **S11** | S16 (job service — core marketplace) |
| **S16** | S22, S23, S32 (creator/connector dashboards, pagination) |

> [!CAUTION]
> If S1, S6, S8, S11, or S16 fails, **HALT ALL DOWNSTREAM EXECUTION** and resolve the blocker before continuing.
