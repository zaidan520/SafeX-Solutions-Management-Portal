# Student Results & GPA View Module (Student Side)

## Objective

The Student Results & GPA View module provides a results-viewing interface for students inside SafeX Solutions' Marks Entry System. It allows a Student to sign in, view their own subject grades grouped by semester, see an automatically calculated GPA, and download a PDF transcript. It also provides the Admin side of the same screen for entering and managing grades.

## What Was Built

This module adds the Student-facing results workflow to the SafeX Portal, on top of the existing Marks Entry System foundation. A Student account can sign in, open the Results page, and see:

- Their results grouped by semester
- A per-result GPA (converted from their percentage grade)
- A cumulative GPA calculated across all their results
- A "Download Transcript" button that generates a PDF summary of their academic record

An Admin account can use the same page to select any student, add/edit/delete results for them, and download their transcript on their behalf.

The module uses:

- `Result` model: stores one grade per student, per semester, per subject.
- `ResultsPage.tsx`: displays the GPA summary card, semester-grouped result tables, and (for Admins) the add/edit/delete controls.
- `generateTranscript.ts`: shared grade-to-GPA conversion logic and PDF transcript generation, used by both the on-screen GPA and the downloadable transcript.

## How It Works

### Backend

The backend uses Express, Mongoose, Zod, and JWT-based role authorization.

Relevant model:

- `server/src/models/Result.ts`
  Stores `studentId`, `semesterId`, `subjectId`, and `grade` (0–100). A unique index on `(studentId, semesterId, subjectId)` prevents duplicate grade entries for the same student/semester/subject combination.

Relevant validation:

- `resultSchema` in `server/src/schemas/resourceSchemas.ts`
  Validates create/update requests for a result (student, semester, subject, grade).

Relevant GPA logic:

- `server/src/lib/generateTranscript.ts`
  - `GRADE_TO_GPA_SCALE`: fixed conversion table (90–100 → 4.0, 80–89 → 3.0, 70–79 → 2.0, 60–69 → 1.0, below 60 → 0.0).
  - `gradeToGpa(grade)`: converts a single percentage grade to a GPA point.
  - `averageGpa(grades[])`: averages GPA points across a list of grades to produce a cumulative GPA.
  - `getStudentResults(studentId)`: fetches all of a student's results (populated with semester and subject details), attaches a computed GPA to each result, and returns the cumulative GPA alongside the scale used.
  - `createTranscriptPdf(studentId)`: reuses `getStudentResults` to generate a PDF transcript with `pdfkit`, listing every result and the cumulative GPA.

GPA is never stored in the database — it is always calculated live from the stored `grade` value. This keeps grades as the single source of truth and avoids GPA drifting out of sync if the scale changes.

Relevant API endpoints:

- `GET /api/results?studentId=<studentId>`
  Returns a student's results, grouped implicitly by including semester info per result, plus a cumulative GPA. **Role-based behavior:**
  - If the logged-in user's role is `Student`, the backend ignores any `studentId` passed in the query string and instead resolves the student's own profile from their JWT (`getStudentProfileForUser`), so a student can never view another student's results.
  - If the logged-in user's role is `Admin`, the provided `studentId` is used as-is.

- `POST /api/results` (Admin only)
  Creates or updates a result via upsert, keyed on `(studentId, semesterId, subjectId)`.

- `PUT /api/results/:id` (Admin only)
  Updates an existing result by ID.

- `DELETE /api/results/:id` (Admin only)
  Deletes a result by ID.

- `GET /api/transcripts/:studentId` (Admin and the owning Student)
  Streams a generated PDF transcript for the given student.

Access control:

- Result routes require authentication.
- Only `Admin` and `Student` roles can access `/api/results`; write operations (`POST`/`PUT`/`DELETE`) are Admin-only.
- A Student can only ever read their own results and download their own transcript — enforced server-side, not by the frontend.

### Frontend

The frontend results UI is implemented in:

- `src/pages/ResultsPage.tsx`
- `src/features/marks/useResults.ts` (data-fetching hook)
- `src/lib/apiTransforms.ts` (`normalizeResult`, converts raw API documents into the frontend's `ResultRecord` shape)

The flow is:

1. The Student opens the Results page.
2. The frontend calls `GET /api/results` (no `studentId` needed for a Student — the backend resolves it).
3. Results are grouped into cards by semester (`internship Week 1`, `internship Week 2`, etc.), each showing subject, grade, and per-result GPA.
4. A "GPA summary" card at the top shows the cumulative GPA across all results.
5. The Student can click "Download Transcript" to fetch and save a PDF via `GET /api/transcripts/:studentId`.

For an Admin, the same page additionally shows a student picker, and "Add result" / "Edit" / "Delete" controls, gated by `role === "Admin" || role === "SuperAdmin"`.

### Auth and Profile Linking

Student access uses the existing SafeX authentication system, and follows the same linking pattern as the Teacher module:

1. An Admin creates a **Student login account** from:
   ```
   Settings -> Create user -> Role: Student
   ```
2. An Admin creates a matching **Student profile** from:
   ```
   Settings -> Manage students
   ```
3. **The Student profile's email must already exist and match the login account's email at the moment the login account is created.** The backend links the two by email inside `POST /api/auth/create-user`, via a one-time `linkProfileToUser` call — it is not re-evaluated later. If the Student profile is created *after* the login account, or the emails don't match exactly at creation time, the profile will show "No login linked" and the Student will see "Student profile is not linked to this account" when they try to view their results.
4. **Correct order:** create the Student profile first (Manage students), then create the matching login account (Create user) with the identical email. If the order is done backwards, the fix is to delete the login account and recreate it after confirming the Student profile already exists with a matching email.

## How To Run And View Locally

1. Open a terminal in the project root:

```powershell
cd "C:\path\to\safex-portal-main"
```

2. Install dependencies:

```powershell
npm install
npm --prefix server install
```

3. Create `server/.env` (copy from `server/.env.example`) with:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=<your MongoDB connection string, local or Atlas>
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
PUBLIC_SITE_URL=http://localhost:5173
```

4. Check the project **root** `.env` (separate from `server/.env`). If it sets `VITE_API_URL` to a production URL, either delete that line or set it to `http://localhost:5000/api` for local development — otherwise the frontend will try to call a production domain instead of your local backend.

5. Start MongoDB (either a local install listening on `127.0.0.1:27017`, or a MongoDB Atlas cluster with your machine's IP allowed under Network Access).

6. Start the app from the project root (do not also start it separately from inside `server/` — this causes a port conflict on 5000):

```powershell
npm run dev
```

7. Confirm both processes start cleanly:
   - `[frontend] Local: http://localhost:5173/`
   - `[backend] MongoDB connected`
   - `[backend] SafeX API running on http://localhost:5000`

8. Open the frontend:

```
http://localhost:5173
```

9. Create the first Super Admin from the sign-in screen.

10. Log in as Super Admin or Admin, then set up test data in this order:
    - `Settings -> Manage students` — add a student profile
    - `Settings -> Create user` — create a login with **Role: Student** using the **same email** as the student profile above
    - `Semesters` — add at least one semester
    - `Subjects` — add at least one subject
    - `Results -> Add result` — select the student, semester, subject, and enter a grade

11. Sign out, then log in as the Student to view their results, GPA summary, and download their transcript.

## Tech Stack Used

- React
- TypeScript
- Vite
- Tailwind CSS
- Express
- MongoDB (Atlas)
- Mongoose
- Zod
- JWT
- pdfkit (PDF transcript generation)

## Challenges Faced

- **Environment file confusion:** The project needs *two* separate `.env` files — one at the project root (frontend, controls `VITE_API_URL`) and one inside `server/` (backend, controls `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`). Copying only the example file without renaming it to exactly `.env`, or leaving the root `VITE_API_URL` pointed at a production domain, both produced misleading errors (a Zod validation crash, and a CORS-preflight failure that was not actually a CORS problem).

- **Port conflicts from duplicate dev servers:** Running `npm run dev` from the project root (which starts both frontend and backend together) *and* separately running the backend from inside `server/` at the same time caused `EADDRINUSE: address already in use :::5000`. The fix was to always start the app from a single command in the project root, and to check for and kill any stray Node processes holding port 5000 before restarting.

- **MongoDB connection string formatting:** A copy-paste error duplicated the `MONGO_URI=` key inside the value itself (`MONGO_URI=MONGO_URI=mongodb+srv://...`), which produced a `MongoParseError: Invalid scheme` rather than an obvious "typo" message. Connection strings from Atlas's onboarding flow need the database name and query parameters (`/safex?retryWrites=true&w=majority`) appended manually — Atlas only provides the bare host portion.

- **Student login accounts not linking to Student profiles:** The backend links a login account to its matching Student profile by email, but only at the moment the login account is created (`POST /api/auth/create-user`). If the Student profile is created *after* the login account, the link is never made, even if the emails are later edited to match. This produced a "Student profile is not linked to this account" error when a Student tried to view their results. The permanent fix is to always create the Student profile first, then the matching login account, in that order.

- **Restricted admin UI access for Super Admin:** The `Settings` page (which contains "Create user" and "Manage students") was originally restricted to the `Admin` role only in the sidebar navigation, even though a Super Admin has the underlying API permissions to perform the same actions. This meant a freshly bootstrapped Super Admin account had no UI path to create additional users or student profiles. The fix was adding `"SuperAdmin"` to that navigation item's allowed roles.