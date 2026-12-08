# Clearpath Funds Recovery Assistance

A lightweight full-stack case-management application for documenting financial loss and tracking assistance. It does **not** promise or guarantee recovery. It must not be used to collect bank passwords, wallet seed phrases, private keys, OTPs, or remote-access credentials.

## Requirements

- Node.js 20+
- MongoDB 6+ (local or hosted)
- npm

## Setup

1. Copy `.env.example` to `.env` and set `MONGODB_URI`, a long random `JWT_SECRET` (at least 32 characters), and the admin account values.
2. Install dependencies: `npm install`
3. Create the first admin: `npm run admin:create`
4. Start the API and frontend: `npm run dev`
5. Open `http://localhost:5173`. The API listens on `http://localhost:4000`.

The API connects to MongoDB at startup. Evidence is stored locally in `uploads/`, served only through an authenticated, case-ownership-checked endpoint. Back up this folder securely along with MongoDB. Configure SMTP variables to deliver password-reset links and enquiry replies. Without SMTP, reset links are written to the API console in development only.

## Production

Set `NODE_ENV=production`, use a managed MongoDB instance, a strong unique `JWT_SECRET`, SMTP credentials, HTTPS, and a persistent private evidence volume. Set `CLIENT_URL` to the exact public frontend origin. Build with `npm run build`; start the API with `npm start`. Deploy the built `client/dist` directory to a static host. Do not expose the uploads directory as a public static folder.

### Deploying the frontend to Vercel

The root `vercel.json` builds the Vite client workspace, publishes `client/dist`, and rewrites deep links (such as `/app/cases/:id`) to the SPA entry point so React Router can resolve them. Keep the Vercel project root set to this repository root. Deploy the Express API separately and set the Vercel build environment variable `VITE_API_URL` to that API's public `/api` URL; do not use the local development fallback in production.

## Features

- Registration, login, signed JWT sessions, profile and password changes, one-hour single-use password reset
- User recovery requests with generated references and restricted PDF/image uploads
- User case dashboard, updates, notifications, support messages, and recovery amount history
- Admin overview, user search/account controls, case status and notes, recovery figure updates, and support inbox
- MongoDB models and indexes for users, cases, amount history, notifications, contact enquiries, support messages, and audit records
- Recovery amounts are separate from reported losses. Outstanding balance is clamped at zero. Amount changes are audited and notify the user, and never represent proof of a transaction.

## REST API

All endpoints are under `/api`. Private endpoints require `Authorization: Bearer <JWT>`.

- `POST /auth/register`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`; `GET /auth/me`
- `GET /dashboard`, `GET|POST /cases`, `GET /cases/:id`, `GET /cases/:id/evidence/:fileId`
- `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`
- `PATCH /profile`, `POST /profile/change-password`
- `POST /contact`, authenticated `GET /contact`
- `GET|POST /support`
- Admin: `GET /admin/overview`, `/admin/users`, `/admin/cases`; user detail/enable-disable; case status and amount updates at `/admin/cases/:id` and `/admin/cases/:id/amounts`; `/admin/support`.

## Security notes

Passwords are hashed with bcrypt. Inputs are validated, auth endpoints rate-limited, API security headers enabled, and user/admin roles enforced. Evidence is limited to five PDF/JPEG/PNG/WebP files up to 5 MB each and is only downloadable by the case owner or an administrator. Add infrastructure-level rate limiting, malware scanning for uploads, backups, monitoring, and an independently reviewed privacy notice and terms before public production use.
