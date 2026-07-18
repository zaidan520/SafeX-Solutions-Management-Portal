# SafeX Solutions API

Express + TypeScript + MongoDB backend for the SafeX Solutions Internship Management System.

## Local Setup

1. Install dependencies:

   ```bash
   npm --prefix server install
   ```

2. Create `server/.env` from `server/.env.example`:

   ```env
   NODE_ENV=development
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/safex
   JWT_SECRET=replace_with_a_long_random_secret
   JWT_EXPIRES_IN=7d
   CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173,https://safexsolutions.com
   PUBLIC_SITE_URL=https://safexsolutions.com
   ```

3. Start MongoDB locally, then open MongoDB Compass and connect to:

   ```txt
   mongodb://127.0.0.1:27017
   ```

   The database name is `safex`.

4. Start the API:

   ```bash
   npm run server:dev
   ```

5. Check health:

   ```txt
   GET http://localhost:5000/api/health
   ```

## First Admin

Create the first admin once:

```http
POST http://localhost:5000/api/auth/bootstrap-admin
Content-Type: application/json

{
  "name": "SafeX Admin",
  "email": "admin@safexsolutions.com",
  "password": "password123"
}
```

After one admin exists, this endpoint returns `409`.

## Main Routes

All routes except `/api/health`, `/api/auth/login`, and `/api/auth/bootstrap-admin` require:

```txt
Authorization: Bearer <jwt>
```

- `POST /api/auth/login`
- `POST /api/auth/bootstrap-super-admin`
- `GET /api/auth/me`
- `GET /api/users` Super Admin only
- `PATCH /api/users/:id/role` Super Admin only
- `PATCH /api/users/:id/status` Super Admin only
- `POST/PUT/DELETE /api/users` Super Admin only
- `GET/POST/PUT/DELETE /api/mentors`
- `GET/POST/PUT/DELETE /api/candidates`
- `GET/POST/PUT/DELETE /api/groups`
- `POST /api/groups/:id/members`
- `DELETE /api/groups/:id/members/:candidateId`
- `PATCH /api/groups/:id/attendance`
- `GET/POST/PUT/DELETE /api/tasks`
- `PATCH /api/tasks/:id/status`
- `GET/POST/PUT/DELETE /api/announcements`

## Marks Entry System Routes

- `GET/POST/PUT/DELETE /api/teachers` Admin only
- `GET /api/students` Admin and Teacher
- `POST/PUT/DELETE /api/students` Admin only
- `GET/POST/PUT/DELETE /api/semesters` Admin only
- `GET /api/subjects` Admin and Teacher. Teachers only see assigned subjects.
- `POST/PUT/DELETE /api/subjects` Admin only
- `GET /api/attendance?subjectId=<subjectId>&date=<yyyy-mm-dd>` Admin and assigned Teacher
- `POST /api/attendance` Admin and assigned Teacher
- `GET /api/results?studentId=<studentId>` Admin and Student. Students receive their own results.
- `POST/PUT/DELETE /api/results` Admin only
- `GET /api/transcripts/:studentId` Admin and Student. Students receive their own transcript PDF.

## Deployment Notes

For production, point DNS for `safexsolutions.com` to the frontend host and serve the API at either:

- `https://api.safexsolutions.com`, or
- `https://safexsolutions.com/api` behind a reverse proxy.

Set `CORS_ORIGIN=https://safexsolutions.com` on the API host.
