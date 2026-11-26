# Northstar HRIS — reference implementation

A reference implementation inspired by BambooHR. This is an original, self-contained
HRIS built to demonstrate genuine domain logic, permissions, state machines,
calculations and UI — not a thin demo. All integrations that would normally talk to
external services are simulated behind explicit, swappable adapters.

## Features

- **Roles & auth** — admin / manager / employee, bcrypt password hashing, `jose`
  JWT in an HTTP-only cookie, rate-limited public endpoints.
- **Employee records** — full CRUD (admin), self-service contact edits, salary
  visible to admins only, unique employee numbers from an atomic sequence,
  duplicate-email detection, cycle-safe manager links, cascade cleanup.
- **Directory** — full-text search, department/status filters, three sort orders,
  bounded pagination (1–100), batched manager-name and report-count lookups.
- **Org chart** — derived from manager links, handles orphaned and circular links
  without recursion loops, collapsible tree UI.
- **Time off** — per-type balances, business-day calculation, overlap detection,
  request/approval state machine, atomic guarded balance deductions and restores,
  idempotency keys, admin balance adjustments that cannot go negative.
- **Performance reviews** — draft → self-submitted → completed flow, goals capped
  at 10, self/manager sections, averaged overall rating, reviewer authorization.
- **Documents** — private records, owner-scoped visibility, simulated storage
  adapter, HMAC-signed short-lived access links with tamper detection.
- **Onboarding** — per-employee checklists, unique task titles per employee,
  status transitions with completion timestamps, progress rollups.
- **Reports** — headcount by department/status, leave usage by type, dashboard
  overview, all via MongoDB aggregation pipelines.
- **UI** — original forest-green/warm-neutral identity, system fonts, inline SVG
  icon set, loading/empty/error states, accessible labels and visible focus,
  responsive from mobile to desktop.

## Setup

```bash
npm install
cp .env.example .env.local      # or use the committed example values
npm run seed                    # wipes ONLY the bamboohr_ref database
npm run dev                     # http://localhost:3000
```

Environment (`.env.local`, git-ignored):

```
MONGODB_URI=mongodb://127.0.0.1:27017/bamboohr_ref
JWT_SECRET=replace-with-a-long-random-secret
PORT=3238
```

Local deploy:

```bash
npm run build && npm start -- -p 3238
```

Other commands: `npm run lint`, `npm run typecheck`, `npm run seed`.

## Demo accounts

All seeded accounts use password `password123`.

| Role | Email |
| --- | --- |
| Admin | dana.whitfield@northstar.example |
| Manager | emily.carter@northstar.example |
| Manager | priya.raghunathan@northstar.example |
| Employee | owen.fitzgerald@northstar.example |
| Employee (zero vacation balance, overlap fixture) | rafael.costa@northstar.example |
| Employee (overlapping requests) | lucas.moreau@northstar.example |
| Employee (future start date) | arjun.nair@northstar.example |

Seed volume: 48 employees, 144 balances, 67 leave requests, 45 reviews, 84
documents and 140 onboarding tasks. The seed includes deliberate fixtures for a
dangling manager link, a two-node manager cycle, overlapping leave, a zero leave
balance, an approver's own request, and a future start date.

## API

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | Create an employee account |
| POST | `/api/auth/login` | public | Sign in |
| POST | `/api/auth/logout` | auth | Clear session |
| GET | `/api/auth/me` | auth | Current actor |
| GET/POST | `/api/employees` | auth / admin | List / create employees |
| GET/PATCH/DELETE | `/api/employees/[id]` | auth / admin | Read / edit / remove |
| GET/PATCH | `/api/employees/me` | auth | Self record / contact details |
| GET | `/api/employees/[id]/reports` | manager/admin | Direct reports |
| GET | `/api/directory` | auth | Search / filter / paginate |
| GET | `/api/org-chart` | manager/admin | Reporting tree |
| GET | `/api/leave/balances` | auth | Balances (self or report) |
| POST | `/api/leave/balances/adjust` | admin | Guarded allocation change |
| GET/POST | `/api/leave/requests` | auth | List / submit requests |
| GET | `/api/leave/requests/[id]` | owner/reviewer/admin | Request detail |
| POST | `/api/leave/requests/[id]/review` | manager/admin | Approve / reject |
| POST | `/api/leave/requests/[id]/cancel` | owner/admin | Cancel and restore |
| GET/POST | `/api/reviews` | auth / manager/admin | List / create reviews |
| GET/DELETE | `/api/reviews/[id]` | auth / admin | Read / delete |
| PATCH | `/api/reviews/[id]/self` | employee | Submit self assessment |
| PATCH | `/api/reviews/[id]/manager` | reviewer/admin | Complete review |
| GET/POST | `/api/documents` | auth | List / add documents |
| GET/DELETE | `/api/documents/[id]` | owner/admin | Read / remove |
| POST | `/api/documents/[id]/access` | viewer | Issue signed link |
| GET | `/api/documents/access` | signed token | Verify signed access |
| GET/POST | `/api/onboarding/tasks` | auth / manager/admin | List / assign tasks |
| PATCH/DELETE | `/api/onboarding/tasks/[id]` | owner or manager/admin | Update / remove |
| GET | `/api/reports/headcount` | manager/admin | Headcount by department |
| GET | `/api/reports/leave-usage` | manager/admin | Leave usage by type |
| GET | `/api/reports/overview` | manager/admin | Dashboard figures |

Pages: `/login`, `/register`, `/dashboard`, `/directory`, `/employees/[id]`,
`/org-chart`, `/time-off`, `/time-off/requests/[id]`, `/reviews`, `/reviews/[id]`,
`/documents`, `/onboarding`, `/reports`.

## Simulation boundary

The only external boundaries are simulated — **no real external service is used
anywhere**:

- `lib/adapters/storage.ts` — `StorageAdapter` issues HMAC-signed private URLs and
  verifies them with constant-time comparison. It does not store object bytes.
  **Swap path:** implement `StorageAdapter` with S3/GCS/Azure presigned URLs and
  replace the exported `storage` instance. Route code only calls the interface.
- `lib/adapters/mailer.ts` — `MailerAdapter` records notifications in a bounded
  in-memory outbox. **Swap path:** implement `MailerAdapter` with SMTP/SES and
  replace the exported `mailer` instance.
- Authentication (`bcryptjs` + `jose`) is local, not an external identity provider.
  Swap by replacing `lib/auth.ts` with an OIDC provider integration.

## Scalability notes

- Cached Mongoose connection with `maxPoolSize: 10`, `minPoolSize: 2`.
- An index for every sort/filter path; unique compound indexes enforce
  one-per-user invariants (email, employee id, `user+type` balances,
  `employee+period` reviews, `storageKey`, `employee+title` tasks).
- Every list endpoint clamps pagination to 1–100; `.lean()` plus explicit
  projections on all list/detail reads.
- Counters use atomic `$inc` (`Sequence`, leave balances); approvals use guarded
  `findOneAndUpdate` with rollback on a lost state race.
- Batched `$in` lookups (capped at 1000 by `teamMemberIds`) and aggregation
  pipelines avoid N+1 queries. Embedded arrays are capped (goals ≤ 10).
- Public endpoints are rate-limited in memory; webhook-style writes use
  idempotency keys where applicable.

`explain()` on the heaviest paths confirms indexed plans:
`status_1_createdAt_-1`, `user_1_status_1`, `department_1_status_1`,
`name_text_jobTitle_text_department_text`, `employee_1_period_1`,
`user_1_type_1`, `employee_1_status_1`, `category_1`.

## Known limitations

- The rate limiter and mailer outbox are process-local; multiple app instances
  would need Redis/shared storage.
- Signed URLs grant access to anyone holding an unexpired token, like real
  presigned URLs; token leakage is out of scope.
- Salary is admin-only by design; there is no compensation history or audit log.
- A manager's team view covers direct reports only, not the full subtree.
- The seed is intentionally small enough to run locally; report aggregations scan
  whole collections rather than maintaining rollup collections.

Top three improvements: shared Redis rate limiting/outbox, materialized report
rollups, and an OIDC provider plus per-employee audit trails.
