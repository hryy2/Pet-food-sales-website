# Lovepet - MERN Stack Pet Food Store

[![CI](https://github.com/hryy2/Pet-food-sales-website/actions/workflows/ci.yml/badge.svg)](https://github.com/hryy2/Pet-food-sales-website/actions/workflows/ci.yml)

## Overview
Lovepet is a responsive online store for pet food built with the MERN stack (MongoDB, Express, React, Node.js). Customers can browse and search products, keep a wishlist, manage a cart and delivery addresses, place cash-on-delivery orders, rate products and reset a forgotten password with an emailed one-time code.

I took over this project as an existing codebase. After reviewing it, I fixed the security and logic problems I found (missing authentication and authorization, mass assignment, IDOR, leaked password hashes, client-controlled order totals, a password-hashing bug that locked users out, insecure OTPs and more), added an automated test suite and made it deployable from environment variables. The `fix/security-hardening` pull request lists every change.

## Live Demo
Frontend: [https://pet-frontend-phi.vercel.app](https://pet-frontend-phi.vercel.app/)

## Tech Stack

| Layer    | Tech |
|----------|------|
| Frontend | React 18, Redux (thunk), React Router 6, Tailwind CSS, Axios |
| Backend  | Node.js, Express 4, Mongoose 7, JWT, bcrypt, Nodemailer, Cloudinary, Multer + Sharp |
| Testing  | Jest, Supertest, mongodb-memory-server (backend); Jest + Testing Library (frontend) |
| CI/CD    | GitHub Actions (tests + build), Jenkins webhook deployment |

## Project Structure

```
Backend/
  app.js            Express app (exported for tests)
  server.js         Connects to MongoDB and starts the server
  controller/       authCtrl, userCtrl, cartCtrl, orderCtrl, productCtrl, ...
  middlewares/      authMiddleware (authMiddleware + isAdmin), error handler, uploads, rate limit
  models/           Mongoose schemas
  routes/           /api/user, /api/product, /api/productCategory, /api/brand, /api/enquiry
  tests/            API tests against an in-memory MongoDB
Frontend/
  src/services/     Redux actions/reducers per feature
  src/Components/   Pages and UI components
```

## Getting Started

Requirements: Node.js 18+ and a MongoDB database (local or Atlas).

### Backend
```bash
cd Backend
cp .env.example .env    # then fill in MONGO_URI, JWT_SECRET, ...
npm install
npm run dev             # http://localhost:5000
```

### Frontend
```bash
cd Frontend
cp .env.example .env.local   # REACT_APP_API_URL=http://localhost:5000/api
npm install
npm start                    # http://localhost:3000
```

### Environment variables

Backend (`Backend/.env.example`):

| Variable | Description |
|----------|-------------|
| `NODE_ENV` | `development`, `production` or `test`. Stack traces are only returned in `development`. |
| `PORT` | Port to listen on (default `5000`). |
| `CLIENT_URL` | Frontend origin(s) allowed by CORS, comma-separated. |
| `TRUST_PROXY` | Set to `1` behind a reverse proxy so rate limiting sees the real client IP. |
| `MONGO_URI` | MongoDB connection string. The server exits if it cannot connect. |
| `JWT_SECRET` | Secret used to sign login tokens. Required. |
| `AUTH_RATE_LIMIT` | Max login/register/reset requests per IP per 15 minutes (default `20`). |
| `MAIL_ID`, `MAIL_PASSWORD`, `MAIL_HOST`, `MAIL_PORT` | SMTP account used to send password-reset codes. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Product image uploads. |

Frontend (`Frontend/.env.example`):

| Variable | Description |
|----------|-------------|
| `REACT_APP_API_URL` | Backend API base URL including `/api`, e.g. `https://api.example.com/api`. Read at build time. |

### Creating an admin

Registration always creates a normal `user`, and the admin endpoints (product, brand and category management, enquiries, users, all orders, order status) require `role: "admin"`. Promote an account directly in MongoDB:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

## Testing

```bash
cd Backend && npm test     # downloads a MongoDB binary on first run (mongodb-memory-server)
cd Frontend && npm test
```

The backend suite covers authentication and authorization on every admin route, mass-assignment protection, the absence of password hashes in responses, the password-reset OTP flow, server-side order pricing with stock reservation and rollback, regex escaping, rating validation, error handling and CORS. CI runs both suites and the frontend production build on every push and pull request.

## Security notes
- Passwords are hashed with bcrypt and never returned by the API (`select: false` plus a `toJSON` transform).
- JWTs are rejected for blocked accounts and after a password change.
- Password-reset codes are generated with `crypto.randomInt`, stored as SHA-256 hashes, expire after 10 minutes, allow 5 attempts and are single-use. The API gives the same response whether or not an email is registered.
- Order totals and stock changes are computed on the server from database prices.
- User input used in regular expressions is escaped, and login, registration and password-reset endpoints are rate-limited.
