# copycat.in backend

Express + MongoDB (Atlas) API for sign up and sign in.

## Environment variables
- `MONGODB_URI` – MongoDB Atlas connection string
- `JWT_SECRET` – long random string used to sign login tokens
- `ALLOWED_ORIGINS` – comma-separated front-end origins (default: https://lorem-ipsum-page.vercel.app)

## Endpoints
- `GET /health`
- `POST /api/auth/signup` `{ name, email, password }`
- `POST /api/auth/signin` `{ email, password }`
- `GET /api/auth/me` with `Authorization: Bearer <token>`
