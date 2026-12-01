# .NET Interview Lab

Interactive study lessons covering 99 ASP.NET Core, REST, C#, EF Core, production, and system-design interview topics.

## Study tools

- Plain-English explanations, C# examples, and concise interview answers.
- A dedicated EF Core lesson covering 20 questions.
- Hidden-answer recall cards and a 60-second timer.
- 55 production and system-design questions across seven parts.
- Nineteen hands-on study sessions: four original, four EF Core, eleven production/system-design.
- Bookmarks, confidence ratings, and reviews scheduled after 1, 3, or 7 days.
- Browser-local progress with JSON export/import backups.

## Run

Open index.html, or serve this directory with a static HTTP server. No build step or package installation is required.

## Hosting

GitHub Pages publishes the root of the main branch. Relative asset URLs work under the repository path. The .nojekyll file disables Jekyll processing.

## Progress and privacy

Lessons are public. Study progress and draft answers are not uploaded to GitHub. Progress is stored in localStorage for the current browser origin; draft practice answers are not saved. Export your progress from the old copy before moving to this site, then import it under My progress. Clearing browser data removes local progress. There is no cross-device sync.

## Technical notes

Examples are focused educational snippets, not a runnable database project. Version-specific EF features and SQL Server-specific behavior are identified in the lessons. Official documentation links are provided for further reading.

## Production and system-design lesson

The new lesson contains the 55 submitted questions in their original order, covering configuration/operations, identity/security, caching/observability, distributed data, APIs/resilience, messaging/workflows, and architecture/scale. Each includes explanations, an example, an interview answer, a nuance callout, a recall question/answer, and a documentation link. The flash-sale topic includes a fuller design walkthrough.

Existing IDs 1–44 and session keys are unchanged; new topic IDs are 45–99. Browser storage and export format remain compatible with earlier progress backups. No new account, backend, or server-side progress store is introduced.

## Verification

Run `node --test tests/site.test.cjs`. These checks exercise content coverage, routes, recall scheduling, legacy progress, and imports in an isolated browser-state harness. They do not compile every educational C# snippet or substitute for database integration tests.
