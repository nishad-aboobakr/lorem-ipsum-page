# copycat.in backend

Express + MongoDB (Atlas) API for copycat.in. Plan and architecture: see the "copycat.in PRD and architecture" doc.

## Layout
- `index.js` – starts the server and connects to MongoDB
- `src/config.js` – reads environment variables
- `src/app.js` – Express app, CORS, routes, error handler
- `src/middleware/` – auth (requireAuth, requireAdmin, optionalAuth), rate limit, errors
- `src/routes/` – `auth`, `admin`, `adminGuides`, `adminCategories`
- `src/models/` – `User`, `Guide`, `Category`
- `src/lib/text.js` – slugs and input checks

## Environment variables (set in Render, never in the repo)
- `MONGODB_URI` – MongoDB Atlas connection string
- `JWT_SECRET` – long random string used to sign login tokens
- `ALLOWED_ORIGINS` – comma-separated front-end origins (default: https://lorem-ipsum-page.vercel.app)
- `ADMIN_EMAILS` – comma-separated emails that become admin when they sign up or sign in

## Endpoints
- `GET /health`
- `POST /api/auth/signup` `{ name, email, password }`
- `POST /api/auth/signin` `{ email, password }`
- `GET /api/auth/me` (Bearer token)
- `POST /api/auth/password` `{ currentPassword, newPassword }` (Bearer token)
- `GET /api/admin/stats` (admin)
- `GET|POST /api/admin/guides`, `GET|PATCH|DELETE /api/admin/guides/:id` (admin; list takes `status`, `category`, `q`, `page`, `limit`)
- `POST /api/admin/guides/:id/publish`, `POST /api/admin/guides/:id/unpublish` (admin; publishing needs a title, the final video and one step)
- `GET|POST /api/admin/categories`, `PATCH|DELETE /api/admin/categories/:id` (admin; a category in use can't be deleted)

Errors are `{ "error": "<message>", "code": "<code>" }`.
