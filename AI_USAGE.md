# AI Usage

## Tools Used

- ChatGPT
- Codex
- Claude Code (rebranding, bug fixes, and follow-up reminders)

## How AI Was Used

AI was used as an implementation and review assistant. It helped with:

- Requirement analysis
- Architecture planning
- Backend implementation support
- Frontend implementation support
- Bug fixing support
- Manual test planning
- Documentation drafting

## AI-Assisted Parts

AI assistance was used for:

- Project planning and phase breakdown
- Prisma/NestJS structure
- Lead scoring logic
- DTO validation and REST API implementation
- Frontend component planning
- Dashboard UX polish
- README drafting
- AI usage documentation drafting
- E2E test checklist preparation

## Manually Reviewed Parts

The following were manually reviewed:

- Generated code
- Business logic
- Data model
- API behavior
- Validation rules
- Error handling
- Frontend UX states
- Documentation accuracy
- Local setup commands

## Accepted Suggestions

Accepted suggestions included:

- Monorepo structure with separate `client` and `server` apps
- Centralized `LeadScoringService`
- Prisma models for `Lead` and `Note`
- Simple deterministic lead scoring logic
- README structure
- TanStack Query for frontend loading and refresh behavior
- Thin controllers with business logic in services

## Rejected Suggestions

Rejected or intentionally deferred suggestions included:

- Authentication
- Role-based access control
- Complex AI lead scoring
- Analytics dashboard
- Advanced workflow automation
- Enterprise abstractions that were unnecessary for the project scope
- Deployment and CI/CD setup

## Reasoning

The goal was to use AI as a productivity tool while keeping engineering decisions, review, and final ownership manual. AI helped accelerate implementation and documentation, but the final scope, trade-offs, code review, and testing decisions remained human-owned.
