# HackMate — backend foundation (in progress)

The supplied project was a frontend-only Next.js prototype: its original store wrote application state to browser `localStorage`, and it had no database or server API. This update adds a real backend foundation.

## Stack
- Next.js Route Handlers (frontend and backend in one application)
- MongoDB Atlas + Mongoose
- bcryptjs password hashing
- `jose` signed session token in an HTTP-only cookie
- Vercel hosting

## Local setup
1. Install Node.js 20.9+ and pnpm.
2. Copy `.env.example` to `.env.local`.
3. Create a MongoDB Atlas cluster and database user. Add your local IP to Atlas Network Access, then put the connection string in `MONGODB_URI`.
4. Generate a secret using `openssl rand -base64 48` and set `AUTH_SECRET`.
5. Run `pnpm install` then `pnpm dev`.
6. Visit `http://localhost:3000/api/health`. A healthy response reports `database: connected`.

## API endpoints added
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Database health check |
| POST | `/api/auth/register` | Create account + session |
| POST | `/api/auth/login` | Verify credentials + session |
| POST | `/api/auth/logout` | Clear session |
| GET | `/api/auth/me` | Current signed-in student |
| PATCH | `/api/profile` | Update own profile |
| GET/POST | `/api/teams` | Browse public teams / create team |
| GET/PATCH/DELETE | `/api/teams/:id` | Read, update or delete team |
| GET/POST | `/api/invitations` | List / send invitations |
| POST | `/api/invitations/:id/respond` | Accept or reject invitation |
| GET/POST | `/api/join-requests` | List / request to join team |
| POST | `/api/join-requests/:id/respond` | Team leader accepts/rejects request |
| GET | `/api/students` | Search student directory |

Protected routes require a signed-in session. Password hashes are never returned by the API.

## Deployment outline
1. Push the repository to GitHub.
2. Import it into Vercel.
3. Add `MONGODB_URI` and `AUTH_SECRET` in Vercel Project Settings → Environment Variables.
4. Deploy and verify `/api/health`.

## Important: current completion status
This is **not yet an end-to-end completed migration**. The existing UI still uses the original localStorage-backed `lib/store.tsx`; its login, signup, team and invitation screens have not yet been switched to these API routes. The API layer is a starting foundation, not proof that all UI flows work against MongoDB. Before presenting the project as complete, migrate the store and UI, add authorization/validation tests, and run a production build with real environment variables.
