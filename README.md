# HackMate

HackMate is a student team-finding and hackathon collaboration app built with Next.js, React and TypeScript.

## Current backend work
The supplied ZIP was a frontend-only prototype using browser localStorage. This codebase now includes a MongoDB/Mongoose API foundation for authentication, profiles, teams, invitations, join requests and student discovery.

**The frontend has not yet been migrated from localStorage to these APIs.** Follow `BACKEND_SETUP.md` for setup and see its implementation-status section before treating this as a completed full-stack release.

## Run locally
```bash
npm install
cp .env.example .env.local
# Set MONGODB_URI and AUTH_SECRET in .env.local
npm run dev
```

Open http://localhost:3000.
