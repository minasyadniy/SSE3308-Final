# TaskBloom 🌱

**FINAL ASSIGNMENT: STUDENT TASK WEB APP**

**SSE3308: WEB APPLICATION DEVELOPMENT**

**LECTURER: DR. ZAINAL BIN ABDUL KAHAR**

**NAME: SYAHMINA SYADNIY BINTI JOHANI**

**MATRIC NUMBER: 224683**

## Project Overview

TaskBloom is a secure, cloud-based student task management application that helps students organize academic responsibilities, manage deadlines and develop consistent productivity habits.

## Live Application

[Access TaskBloom](https://student-task-system-beta.vercel.app)

## Features

- User registration, login and logout
- Task creation, editing, completion and deletion
- Optional descriptions and deadlines
- Customizable subject folders
- Calendar and deadline tracking
- Real-time synchronization
- Daily productivity goals and streaks
- Profile management
- Light, dark and system appearance modes
- Responsive mobile, tablet and desktop interface

## Technology Stack

- **Frontend:** React, Vite, Tailwind CSS and daisyUI
- **Authentication:** Supabase Auth
- **Database:** Supabase PostgreSQL
- **Cloud Functions:** Vercel Serverless Functions
- **Real-time Updates:** Supabase Realtime
- **Security:** Row Level Security (RLS)
- **Deployment:** Vercel

## Backend Integration

Supabase Auth manages user registration, login and authenticated sessions. React sends authenticated HTTP requests to Vercel Cloud Functions for task creation, updating, completion and deletion.

The Cloud Functions verify access tokens, validate inputs and enforce record ownership before performing database operations.

Supabase PostgreSQL provides persistent data storage, while database triggers and private Supabase Realtime channels enable automatic data synchronization.

Row Level Security restricts students to accessing their own records, while direct frontend database modifications are restricted.

## Setup Instructions

### 1. Install Dependencies

Clone this repository:

```bash
git clone https://github.com/minasyadniy/SSE3308-Final.git
cd SSE3308-Final/student-task-system
npm install
```

### 2. Configure Supabase

Create a new Supabase project and enable email/password authentication.

Execute the SQL scripts in the `supabase/` directory in the following order:

1. `schema.sql` — Database tables, relationships, constraints, functions, triggers, permissions and Row Level Security policies.
2. `realtime.sql` — Private Realtime channel authorization policy.

Ensure that authenticated students have read-only access to the application tables by applying the following permissions to the new database:

```sql
REVOKE ALL ON TABLE
    public.tasks,
    public.subjects,
    public.task_completion_events
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
    public.tasks,
    public.subjects,
    public.task_completion_events
TO authenticated;
```

Disable public Realtime channel access and configure the required authentication redirect URLs.

### 3. Configure Environment Variables

Create a `.env.local` file in the `student-task-system` directory.

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key

SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_publishable_key
SUPABASE_SECRET_KEY=your_secret_key
```

Replace the placeholders with your own Supabase project credentials.

The secret key must remain server-side and must never be exposed in frontend code or committed to GitHub.

### 4. Run Locally

Link the application to a Vercel project:

```bash
npx vercel link
```

Start the development server:

```bash
npx vercel dev --listen 3000
```

Open http://localhost:3000 in your browser.

## Deployment Instructions

1. Create or link a Vercel project.
2. Set the root directory to `student-task-system` when importing the entire GitHub repository.
3. Select Vite as the framework preset.
4. Configure the five required environment variables in Vercel.
5. Set the build command to `npm run build`.
6. Set the output directory to `dist`.
7. Deploy the application:

```bash
npx vercel deploy --prod
```

8. Update the Site URL and Redirect URLs in Supabase Authentication settings using the production website address.

## Security Implementation

TaskBloom implements multiple layers of security:

- Authentication and access token verification
- Server-side input validation
- Record ownership verification
- Row Level Security for database reads
- Restricted direct database modifications
- Private user-specific Realtime channels
- Secure environment variable management

## Security Testing

Automated security testing was conducted against the production deployment using two separate authenticated student accounts.

The tests verify account isolation, authentication, input validation, unauthorized task modification and deletion, database permissions and data integrity.

**Test Results:**

- Total tests: 34
- Passed: 34
- Failed: 0
- Pass rate: 100%

The automated testing implementation is available in `scripts/security-test.mjs`.

---

*TaskBloom — Grow at your own pace.*
