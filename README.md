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
- Light, dark and system modes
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

Supabase Auth manages user registration, login and authenticated sessions. React sends authenticated requests to Vercel Cloud Functions for task creation, updating, completion and deletion.

The Cloud Functions verify access tokens, validate inputs and check record ownership before performing database operations. Supabase PostgreSQL stores the records, while Supabase Realtime synchronizes changes with the user's dashboard.

Row Level Security restricts students to accessing their own records, and direct frontend database writes are restricted.

## Setup Instructions

### 1. Install Dependencies

Clone this repository, navigate to the `student-task-system` directory and run:

```
npm install
```

### 2. Configure Supabase

Create a Supabase project and enable email/password authentication.

Execute the SQL scripts in the `supabase/` directory in the following order:

1. `schema.sql`
2. `realtime.sql`
3. `task_details.sql`
4. `subjects.sql`

Disable public Realtime channel access and configure the authentication redirect URLs.

### 3. Configure Environment Variables

Create a `.env.local` file in the application directory.

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key

SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_publishable_key
SUPABASE_SECRET_KEY=your_secret_key
```

Replace the placeholders with your Supabase project credentials.

The secret key must remain server-side and must never be committed to GitHub.

### 4. Run Locally

```
npx vercel link
npx vercel dev
```

Open http://localhost:3000 in your browser.

## Deployment Instructions

1. Create or link a Vercel project.
2. Select Vite as the framework preset.
3. Configure the required production environment variables.
4. Set the build command to `npm run build`.
5. Set the output directory to `dist`.
6. Run the following deployment command:

```
npx vercel deploy --prod
```

7. Update the Site URL and Redirect URLs in Supabase Authentication settings using the production website address.

## Security

TaskBloom protects student data through authenticated access, Row Level Security, server-side ownership checks, input validation and private Realtime channels.

---

*TaskBloom — Grow at your own pace.*
