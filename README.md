# VAF 2.0 Backend

NestJS, Prisma, PostgreSQL, JWT, Nodemailer, Cloudinary, and Stripe backend for VAF 2.0.

## Prerequisites

- Node.js 20 or newer
- PostgreSQL
- npm

## Setup

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

The API listens on `http://localhost:3000/api` by default.

## Environment

Copy `.env.example` and set real values locally or in the deployment provider. Never commit `.env` or secrets.

Required for startup:

- `DATABASE_URL`
- `JWT_SECRET_KEY` (at least 32 characters)

Optional integrations:

- `EMAIL_USER`, `EMAIL_PASS`
- `BIRTHDAY_ADMIN_CC`, `ADMIN_EMAIL_CC`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `STRIPE_SECRET_KEY`, `FRONTEND_URL`

## Database migrations

Create a migration after schema changes:

```bash
npx prisma migrate dev --name describe_the_change
```

Deploy migrations:

```bash
npm run migrate:deploy
```

Do not use destructive database reset commands in production.

## Tests

```bash
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run build
```

## Deployment

- Set all required environment variables in the hosting provider.
- Run `npx prisma migrate deploy` during deployment or from a controlled release job.
- Set `NODE_ENV=production`.
- Add the frontend production origin to the CORS allowlist in `src/main.ts` and `src/auth/csrf/csrf.guard.ts`.
- Use HTTPS in production so Secure and SameSite=None authentication cookies work.
