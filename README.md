# RTU Voice

RTU Voice is an AI-assisted student concern and feedback management system for Rizal Technological
University – Pasig Campus. It is the capstone project of Group 4Voices (BSIT), Institute of Computer
Studies. The system provides separate portals for students, central administrators, departments, and
the superadmin. The requirements are defined in the System Requirements Specification (SRS).

## System overview

- **Students** register with an `@rtu.edu.ph` email (agreeing to the Privacy Notice and verifying a
  one-time code), submit concerns with evidence, track a concern by Tracking ID, view their history,
  and can opt in to sharing a depersonalized summary on the public dashboard (off by default).
- **Administrators** review new concerns, assign a department (assigning approves the concern) or
  reject it with a reason, reassign while a concern is still Assigned, and view statistics.
- **Departments** work only on concerns assigned to them: they set the status, post update messages
  for students, return concerns they do not handle, and view department statistics.
- **Superadmin** manages admin, department, and student accounts and the departments, and reviews
  the activity log.

The application uses Next.js App Router, React, TypeScript, CSS Modules, Supabase Auth and
PostgreSQL RPCs, Resend for email, and an optional custom OpenAI-compatible endpoint, OpenRouter,
and Groq for AI-assisted complaint analysis. Complaint and account data is not stored in browser
`localStorage`; the Department Portal stores only guidance-hint preferences and dismissals there.

## Key rules

- **Roles:** 1 student, 2 admin, 3 department, 4 superadmin.
- **Statuses:** 1 pending, 2 assigned, 3 in progress, 4 resolved, 5 rejected.
- **Status flow:** Assigned → In Progress → Resolved, strictly forward. The only way back is a
  department returning an Assigned concern to the admin, which sets it to Pending. A department that
  returned a concern cannot be assigned it again.
- **Pseudonymous, not anonymous:** each concern is linked to the student's account. No portal screen
  shows the student's identity, and departments never receive it. Details inside the text or files can
  still identify a student.
- **AI priority** (High, Medium, Low) is created when an admin assigns a department, and is visible
  only to admins and departments, never to students or on the public dashboard. The AI title and
  summary are generated only for concerns the student chose to share, and the first AI result is never
  overwritten.
- **SLA targets:** acknowledge within 1 / 3 / 5 days and resolve within 7 / 14 / 21 days for High /
  Medium / Low. The acknowledge clock restarts at every assignment and stops at In Progress; the
  resolve deadline is fixed at the first assignment.
- **Evidence:** up to 5 files and 5 MB combined (JPG/JPEG, PNG, WebP, MP3, M4A, WAV, PDF, MP4).

## Requirements

- Node.js 20.9 or newer (Node.js 22 LTS recommended)
- npm
- A configured Supabase project with the schema, database functions, and access policies expected
  by this application
- A private Supabase Storage bucket named `complaint-evidence`
- A Resend account and verified sender address for OTP and notification email
- At least one working AI provider: a configured custom endpoint, an OpenRouter key, or a Groq key.
  Without one, admins cannot assign concerns because the AI priority is required at assignment.
- The scheduled retention jobs (see Data retention)

## Local setup

Run these commands from this project directory:

```bash
npm ci
```

Create a `.env.local` file in the project root:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SECRET_KEY=your-server-only-supabase-secret-key

AUTH_COOKIE_SECRET=replace-with-a-random-secret
RESEND_API_KEY=re_your_resend_api_key
MAIL_FROM="RTU Voice <no-reply@your-verified-domain>"
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Optional: append the portal link to notification emails.
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional custom OpenAI-compatible chat-completions endpoint (tried first when configured).
# CUSTOM_URL=
# CUSTOM_API_KEY=ollama
# CUSTOM_MODEL=complaint-model-v7

# AI analysis. After the custom endpoint, OpenRouter primary/fallback and then Groq primary/fallback
# are tried. Only configured providers are used; at least one working provider is needed to assign.
OPENROUTER_API_KEY=
# OPENROUTER_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
# OPENROUTER_FALLBACK=google/gemma-4-31b-it:free
GROQ_API_KEY=
# GROQ_MODEL=openai/gpt-oss-120b
# GROQ_FALLBACK=openai/gpt-oss-20b

# Development only. This logs OTPs to the server console; keep false in production.
LOG_OTP=false
```

Generate a random value for `AUTH_COOKIE_SECRET`, for example:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`,
`AUTH_COOKIE_SECRET`, `RESEND_API_KEY`, `MAIL_FROM`, and `NEXT_PUBLIC_SITE_URL` are required by
the current application. Use the actual project URL and keys from Supabase, and a sender address
verified with Resend.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Do not commit `.env.local` or expose `SUPABASE_SECRET_KEY`, `AUTH_COOKIE_SECRET`, or
`RESEND_API_KEY`. The Supabase secret key is used only by server-side code and bypasses Row Level
Security (RLS). Never prefix it with `NEXT_PUBLIC_`.

## Portals and routes

| Portal | Main routes | Purpose |
| --- | --- | --- |
| Public and authentication | `/`, `/about`, `/privacy`, `/terms`, `/login`, `/register`, `/forgot-password` | Public information, registration, login, and password recovery |
| Student | `/dashboard`, `/report`, `/track`, `/history`, `/public-dashboard`, `/profile` | Submit and follow concerns, manage a profile, and browse shared summaries |
| Central admin | `/admin`, `/admin/complaints`, `/admin/assigned`, `/admin/in-progress`, `/admin/resolved`, `/admin/statistics`, `/admin/profile` | Review the validation and master tracking queues, assign, reassign, or reject concerns, and view statistics |
| Department | `/department`, `/department/needs-attention`, `/department/complaints`, `/department/assigned`, `/department/in-progress`, `/department/resolved`, `/department/statistics`, `/department/profile` | Work on complaints assigned to the signed-in department |
| Superadmin | `/superadmin`, `/superadmin/students`, `/superadmin/departments`, `/superadmin/activity`, `/superadmin/profile` | Manage staff accounts, student accounts, and departments, and review the activity log |

Students register with an `@rtu.edu.ph` email address, agree to the Privacy Notice, and verify the
email with an emailed one-time code. The account is created only after the code is verified. Staff
accounts are created by the superadmin without a password; staff set one through **Forgot Password**.
After login, the account role determines the portal destination.

### One-time codes

Codes are valid for 10 minutes and usable once, with 3 wrong attempts per code. A new code can be
requested at most once every 60 seconds, and at most 5 codes can be issued per email address and
purpose in any rolling 24 hours. A new code invalidates the previous one. Codes are stored only as
keyed hashes.

## Guidance and loading feedback

- The **Department Dashboard** provides a **Guidance Hints** toggle (off by default) with contextual
  next-step hints beside complaint actions. Users can dismiss a hint temporarily with **Got it** or
  until guidance is re-enabled with **Don't show again**. Hints never change complaint data.
- Filter changes in Admin, Department, and Superadmin lists, the Student Public Dashboard, and the
  Admin Statistics department filter show progress feedback while results update. Complaint
  detail and update requests show a loading state in the Student, Admin, and Department portals.

## Email notifications

Complaint emails are plain text, sent through Resend after the response is returned. OTP emails use a
branded HTML template.

| Event | Recipient | Notes |
| --- | --- | --- |
| New assignment | Assigned department | Tracking ID only; no student information |
| Reassignment | Previous and new department | Tracking ID only |
| Concern returned | Admins | Tracking ID and the return reason |
| Status changed | Student | May address the student by name |
| New update message | Student | May address the student by name |
| OTP codes | Student or staff | Registration and password reset |

## Application structure

```text
src/
  actions/       Server actions for authentication and portal operations
  app/           App Router routes and layouts for each portal
  components/    Shared UI and portal-specific components
  features/      Feature types, validation, and business logic
    auth/          OTP, password rules, role guards
    student/       Complaint form, evidence upload, public dashboard types
    admin/         Queues, SLA text, department options
    department/    Lists, needs-attention, hint rules
    superAdmin/    Accounts, departments, activity log
    shared/        Paging, validation helpers, status labels, background tasks
    ai/            Complaint analysis and prompts
  lib/           Supabase clients, email, formatting, and shared utilities
  styles/        Global styles and design tokens
tests/           Vitest tests
```

Portal pages use server-side actions and Supabase RPCs for data operations. The signed-in
Supabase session is used for normal database access; privileged server-side operations use the
secret key. Access is checked at three levels: the server action checks the role, the database
function checks the role again, and RLS applies to normal queries. Status transitions, role checks,
and activity logging are enforced by database functions, so they cannot be bypassed from the browser.
Deactivated accounts stop working immediately.

Complaint evidence is uploaded to the private Supabase Storage bucket `complaint-evidence` under
random file names. Files are opened only through signed links that last 60 seconds, after the
database function confirms the user may see the file (students: their own, departments: assigned to
them, admins and superadmin: all). Staff see neutral labels such as "Evidence 1" instead of file names.

## AI analysis

When an admin assigns a department for the first time, a server-only function sends the original
title and description (truncated) to the AI providers. If configured, a custom OpenAI-compatible
chat-completions endpoint is tried first, followed by OpenRouter (primary model), OpenRouter
(fallback model), Groq, then a second Groq model. The attempts share a 60-second total limit.
It returns a priority and, only when the student opted in to sharing, a depersonalized public title
and summary. If every attempt fails, the assignment fails and the admin can retry. The text sent to
the provider is described in the Privacy Notice. Run `npm run test:ai` to test the AI setup.

## Data retention

Four daily jobs run in Philippine time and are provisioned in the Supabase project (not in this
repository): `pg_cron` calls the `retention-sweep` Edge Function, and three database functions.

| Time | Job | What it does |
| --- | --- | --- |
| 03:00 | `retention-sweep` | Deletes evidence files from storage, then anonymizes due complaints and purges rejected ones |
| 03:30 | `anonymize-inactive-students` | Removes deactivated student accounts after the grace period |
| 03:40 | `purge-expired-archive` | Deletes archive records past their retention |
| 03:50 | `cleanup-otp` | Deletes OTP records older than 2 days |

- Rejected complaints are permanently deleted 30 days after rejection.
- Resolved complaints are anonymized 1 year after resolution into an archive that keeps only trend
  data (category, department, priority, dates, SLA results, return count); the archive is deleted
  after 5 years.
- A deactivated student account is removed after 30 days, once none of the student's complaints is
  Pending, Assigned, or In Progress.
- The Edge Function needs `CRON_SECRET`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`, and the
  database job reads `project_url` and `cron_secret` from Supabase Vault.

## Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |
| `npm run test:run` | Run the Vitest suite once |
| `npm test` | Run Vitest in its default mode |
| `npm run test:ai` | Test the AI analysis with `.env.local` |
| `npm run lint` | Run ESLint (an ESLint configuration is not currently included in this repository) |

## Security notes

- Authentication, role checks, and data access must be enforced server-side. Do not rely on
  client-side visibility or form validation for authorization.
- Keep the Supabase secret key on the server. It bypasses RLS; privileged operations must verify
  the current user and intended action before using it.
- Keep database RLS policies and RPC authorization aligned with the student, admin, department,
  and superadmin roles.
- Students never receive the AI priority, and departments never receive the AI title and summary or
  the student's identity.
- `LOG_OTP` prints one-time codes to the server console. Use it only for local development and
  leave it disabled in production.