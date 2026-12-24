# Call Center Workspace

A lightweight CRM/call-center workspace for managing leads, prioritizing opportunities, and moving prospects through a sales workflow.

Leads are scored automatically, sorted by priority, and paired with a recommended next action. Reps can log notes and schedule follow-up reminders so no lead is forgotten.

## Features

- Lead CRUD
- Lead scoring
- HOT / WARM / COLD classification
- Sales workflow statuses
- Notes on leads
- Call logging with outcomes (connected, callback requested, not interested, voicemail, no answer, wrong number)
- Follow-up reminders with overdue and due-today indicators
- Search and filtering
- Paginated lead queue
- CSV export of the filtered lead queue
- CSV import with duplicate detection
- Duplicate warning when creating or editing a lead
- Persistent PostgreSQL storage
- Recommended next actions for sales reps

## Tech Stack

Frontend:
- Next.js
- TypeScript
- TanStack Query
- Axios
- Tailwind CSS

Backend:
- NestJS
- TypeScript
- Prisma

Database:
- PostgreSQL

## Project Structure

```text
client/             Next.js frontend
server/             NestJS API, Prisma schema, migrations
docker-compose.yml  Local PostgreSQL service
README.md           Project documentation
AI_USAGE.md         How AI tools were used
```

## Setup

### Prerequisites

- Node.js 22 or newer
- pnpm 11
- Docker

### PostgreSQL

Start the local PostgreSQL container from the repository root:

```bash
docker compose up -d
```

The included Docker Compose file exposes PostgreSQL on local port `55432`.

### Backend

```bash
cd server
cp .env.example .env
pnpm install
pnpm db:migrate
pnpm start:dev
```

The API runs on port `3001`. Installing also generates the Prisma client. `GET /health` reports whether the API can reach the database.

Environment variables:

- `DATABASE_URL`: PostgreSQL connection string
- `PORT`: API port, `3001` by default
- `CORS_ORIGIN`: comma-separated frontend origins; local ports 3000-3009 are allowed when unset

### Frontend

In a second terminal:

```bash
cd client
cp .env.example .env.local
pnpm install
pnpm dev
```

Open:

```text
http://localhost:3000
```

## Running With Docker / PostgreSQL

This repository includes a PostgreSQL service in `docker-compose.yml`.

```bash
docker compose up -d
```

Connection details:

```text
Host: 127.0.0.1
Port: 55432
Database: call_center
User: postgres
Password: postgres
```

## Architecture

- Next.js handles the user interface, lead dashboard, forms, filtering, and interaction states.
- NestJS exposes a REST API for leads, workflow updates, and notes.
- Prisma handles database access and migrations.
- PostgreSQL stores leads, notes, statuses, scoring output, and timestamps.
- Business logic such as scoring, classification, workflow updates, and note side effects lives in backend services.

The frontend intentionally does not calculate or persist business-critical scoring. It displays the score and classification returned by the backend.

## Data Model

### Lead

A lead represents a sales opportunity.

Fields:
- `id`
- `name`
- `company`
- `email`
- `phone`
- `status`
- `score`
- `classification`
- `opportunityValue`
- `lastContactAt`
- `followUpAt`
- `notes`
- `createdAt`
- `updatedAt`

### Note

A note represents an interaction or call log for a lead.

Fields:
- `id`
- `content`
- `outcome` (set when the note logs a call)
- `leadId`
- `createdAt`

## API Overview

Base URL for local development:

```text
http://localhost:3001
```

Endpoints:

- `GET /leads`  
  Returns leads ordered by score descending, including notes.

- `GET /leads/:id`  
  Returns one lead with notes.

- `POST /leads`  
  Creates a lead. The backend calculates score and classification.

- `POST /leads/check-duplicate`  
  Takes `name`, `company`, `email`, `phone`, and an optional `excludeId` (the lead being edited), and returns `{ "duplicate": { "match", "lead" } }`, or `null` when no existing lead matches.

- `POST /leads/import`  
  Creates up to 1000 leads from `{ "leads": [...] }`. Returns the number created and the rows skipped as duplicate or invalid.

- `PATCH /leads/:id`  
  Updates lead fields and recalculates score/classification.

- `PATCH /leads/:id/status`  
  Updates workflow status, sets `lastContactAt`, and recalculates score/classification.

- `PATCH /leads/:id/follow-up`  
  Schedules a reminder with `{ "followUpAt": "<ISO date>" }`, or clears it with `null`. The date must be in the future and the lead must be open.

- `DELETE /leads/:id`  
  Deletes a lead and its notes.

- `POST /notes`  
  Creates a note, or logs a call when `outcome` is set (`content` is then optional). Updates the lead’s `lastContactAt` and recalculates score/classification, except for `VOICEMAIL`, `NO_ANSWER`, and `WRONG_NUMBER`, because the lead was not reached.

- `GET /health`  
  Returns `200` when the API and database are available.

## Lead Scoring Logic

Scoring is centralized in `LeadScoringService`.

Rules:
- Email present: `+20`
- Phone present: `+20`
- Company present: `+15`
- `opportunityValue > 5000`: `+25`
- `lastContactAt` within 7 days: `+20`
- `lastContactAt` within 30 days: `+10`
- Score is capped at `100`

Contact recency changes with time, so the score is recalculated whenever a lead is read.

Classification:
- `80-100` = `HOT`
- `50-79` = `WARM`
- `0-49` = `COLD`

Recommended actions:
- `HOT`: Call within 24h
- `WARM`: Schedule follow-up
- `COLD`: Nurture lead
- Follow-up date reached: Follow up now
- `WON` or `LOST`: No action needed

## CSV Import

The file needs a header row with a `Name` column. `Company`, `Email`, `Phone`, `Status`, `Opportunity value`, and `Last contact` (ISO date, such as `2026-01-31`) are optional, and other columns are ignored. Files exported from the app can be imported again, but notes and follow-ups are not included.

Duplicate rows are skipped.

## Duplicate Detection

Imported rows are compared with existing leads and earlier rows. The create and edit forms compare with existing leads and show a warning, but the lead can still be saved. Edits are checked only when the name, company, email, or phone changes. A lead is a duplicate when it has:

- The same email, ignoring case
- The same phone, ignoring formatting, unless both leads have different emails
- The same name and company, when the lead being checked has no email or phone

Phone numbers with and without a country code are not matched. `POST /leads` and `PATCH /leads/:id` do not reject duplicates.

## Workflow

Supported lead statuses:

- `NEW`
- `CONTACTED`
- `FOLLOW_UP`
- `QUALIFIED`
- `WON`
- `LOST`

Users can update a lead’s status from the detail panel. Status updates are handled by the backend and also update `lastContactAt`, reflecting a recent workflow interaction. Moving a lead to `WON` or `LOST` clears its follow-up reminder.

## Technical Decisions

- Next.js was used for a fast, typed frontend with a simple dashboard-focused UI.
- NestJS was used to keep backend modules, controllers, services, and dependency injection clear.
- PostgreSQL was used for durable relational storage.
- Prisma was used for schema modeling, migrations, and type-safe database access.
- The scoring model is simple and deterministic rather than AI-based so it is easy to understand and verify.
- A monorepo keeps frontend, backend, database configuration, and documentation together.

## Trade-offs

Intentionally left out to keep the project small:

- Authentication
- Role-based permissions
- Advanced analytics
- Server-side pagination
- Complex workflow automation
- Deployment
- CI/CD

## Future Improvements

- Authentication
- Server-side pagination
- Richer analytics
- AI-generated call summaries
- AI-powered scoring
- Email or push notifications for follow-ups
- Audit logs
- Deployment
- CI/CD

## Production Considerations

For 100+ sales reps, the application would need:

- Authentication and authorization
- Rate limiting
- Stronger input sanitization and validation
- Server-side pagination and database indexing
- Monitoring and error tracking
- Database backups
- Audit logging
- Horizontal backend scaling
- Managed PostgreSQL
- More robust environment/configuration management

## Testing

Backend (the end-to-end tests need the database running):

```bash
cd server
pnpm lint
pnpm test
pnpm test:e2e
```

Frontend:

```bash
cd client
pnpm lint
pnpm build
```

Manual E2E checklist:

- Create a lead
- Confirm score and classification are calculated
- Confirm the lead appears in the list
- Create a lead with the same email and confirm the duplicate warning
- Change a lead's email to another lead's and confirm the duplicate warning
- Edit lead details
- Confirm score/classification recalculates when relevant
- Change workflow status
- Confirm `lastContactAt` updates
- Add a note
- Confirm empty notes are rejected
- Log a call with no answer and confirm `lastContactAt` does not change
- Schedule a follow-up, then clear it
- Delete a lead
- Confirm the lead and its notes are removed from the list
- Refresh the page
- Confirm leads, notes, statuses, and edits persist
- Restart frontend/backend
- Confirm PostgreSQL data remains
- Search and filter leads
- Clear filters
- Page through more than 10 leads and change the page size
- Export the filtered queue to CSV and open it in a spreadsheet
- Import a CSV, then import it again and confirm every row is skipped as a duplicate
- Confirm loading, empty, and error states

## Known Limitations

- No authentication
- Pagination is client-side; the API returns all leads in one response
- Simple deterministic scoring model
- Local-only setup unless deployed
- No audit log
- No automated browser E2E test suite
