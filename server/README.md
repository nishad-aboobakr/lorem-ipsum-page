# copycat.in backend

Express + MongoDB (Atlas) API for copycat.in. Plan and architecture: see the "copycat.in PRD and architecture" doc.

## Layout
- `index.js` – starts the server and connects to MongoDB
- `src/config.js` – reads environment variables
- `src/app.js` – Express app, CORS, routes, error handler
- `src/middleware/` – auth (requireAuth, requireAdmin, optionalAuth), rate limit, errors
- `src/routes/` – `auth`, `admin`, `adminGuides`, `adminCategories`, `guides` (public library), `me` (saved guides)
- `src/models/` – `User`, `Guide`, `Category`
- `src/lib/text.js` – slugs and input checks

## Environment variables (set in Render, never in the repo)
- `MONGODB_URI` – MongoDB Atlas connection string
- `JWT_SECRET` – long random string used to sign login tokens
- `ALLOWED_ORIGINS` – comma-separated front-end origins (default: https://lorem-ipsum-page.vercel.app)
- `ADMIN_EMAILS` – comma-separated emails that become admin when they sign up or sign in
- `API_URL` – the API's own address, used in unsubscribe links (default: https://api.copycat.video)
- `NEW_GUIDE_EMAILS` – `off` (default), `log` (write the mail to the log, send none), `test` (send only to `NEW_GUIDE_EMAILS_TEST_TO`) or `on`
- `NEW_GUIDE_EMAILS_SINCE` – ISO time; only guides first published after it are announced (needed unless off)
- `NEW_GUIDE_EMAILS_TEST_TO` – the one address that gets mail in test mode
- `NEW_GUIDE_EMAILS_GAP_MS` (default 600) – the pause between mails

## New-guide emails
The server listens to the database (a MongoDB change stream) and sends the moment a guide becomes published, whether from the dashboard or written straight to the database; there is no timer. It also looks once at start for guides published while it was down. Only guides first published in the last 3 days, after `NEW_GUIDE_EMAILS_SINCE`, are announced. Each guide is claimed once, so edits, unpublishing and publishing again never send a second mail. It goes only to active members with a confirmed email who turned "New guides" on, at sign-up (an unticked box) or on the account page; nobody is on by default. Every mail has an unsubscribe link and one-click `List-Unsubscribe` headers.

## Endpoints
- `GET /health`
- `POST /api/auth/signup` `{ name, email, password }`
- `POST /api/auth/signin` `{ email, password }`
- `GET /api/auth/me` (Bearer token)
- `POST /api/auth/password` `{ currentPassword, newPassword }` (Bearer token)
- `GET /api/categories` – categories that have published guides
- `GET /api/guides` – published guides; takes `category` (slug), `q`, `access=free`, `page`, `limit`
- `GET /api/guides/:slug` – one guide; a members-only guide leaves out its video, prompts and steps unless the reader has access
- `PUT /api/me/email-prefs` `{ newGuides: true|false }` (Bearer token)
- `GET|POST /api/email/unsubscribe?u=<id>&s=<signature>` – one-click unsubscribe from new-guide emails
- `GET /api/me/saved`, `PUT|DELETE /api/me/saved/:guideId` (Bearer token)
- `GET /api/admin/stats` (admin)
- `GET|POST /api/admin/guides`, `GET|PATCH|DELETE /api/admin/guides/:id` (admin; list takes `status`, `category`, `q`, `page`, `limit`)
- `POST /api/admin/guides/:id/publish`, `POST /api/admin/guides/:id/unpublish` (admin; publishing needs a title, the final video and one step)
- `GET|POST /api/admin/categories`, `PATCH|DELETE /api/admin/categories/:id` (admin; a category in use can't be deleted)

Errors are `{ "error": "<message>", "code": "<code>" }`.
