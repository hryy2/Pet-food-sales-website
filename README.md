# Lovepet - MERN Stack Pet Food Store

[![CI](https://github.com/hryy2/Pet-food-sales-website/actions/workflows/ci.yml/badge.svg)](https://github.com/hryy2/Pet-food-sales-website/actions/workflows/ci.yml)

## Overview
Lovepet is a responsive online store for pet food built with the MERN stack (MongoDB, Express, React, Node.js). Customers can browse and search products, keep a wishlist, manage a cart and delivery addresses, place cash-on-delivery orders, rate products and reset a forgotten password with an emailed one-time code.

I took over this project as an existing codebase. After reviewing it, I fixed the security and logic problems I found (missing authentication and authorization, mass assignment, IDOR, leaked password hashes, client-controlled order totals, a password-hashing bug that locked users out, insecure OTPs and more), added an automated test suite and made it deployable from environment variables. The `fix/security-hardening` pull request lists every change.

## Live Demo
Frontend: [https://pet-frontend-phi.vercel.app](https://pet-frontend-phi.vercel.app/)

## Screenshots

| Homepage | Store |
|----------|-------|
| ![Homepage with a banner, category buttons and top deals](docs/screenshots/home.webp) | ![Store filtered to cat food](docs/screenshots/store.webp) |

![Product page with size, colour and stock](docs/screenshots/product.webp)

| Homepage | Store | Checkout | Orders |
|----------|-------|----------|--------|
| ![Homepage on a phone](docs/screenshots/home-mobile.webp) | ![Store on a phone](docs/screenshots/store-mobile.webp) | ![Checkout on a phone](docs/screenshots/checkout-mobile.webp) | ![Order history on a phone](docs/screenshots/orders-mobile.webp) |

The brands, products and pictures are made up; the pictures are drawn by scripts in this repository.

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
  scripts/          seed.js (demo data), scripts that draw the product images, banners and icons, migrations
  tests/            API tests against an in-memory MongoDB
Frontend/
  src/services/     Redux actions/reducers per feature
  src/Components/   Pages and UI components
  public/images/products/  Generated packaging images for the demo products
docs/screenshots/   Pictures used in this README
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

Registration always creates a normal `user`, and the admin endpoints (product, brand and category management, enquiries, users, all orders, order status) require `role: "admin"`. Register the account first, then either run the seed script with `ADMIN_EMAIL` (see below) or promote it directly in MongoDB:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

## Demo data

`Backend/scripts/seed.js` fills the database with a demo catalogue:

- the categories **Dog Food, Cat Food, Dog Toy, Cat Toy** (the same names as the homepage category buttons, which link to `/store?category=<name>`);
- five made-up brands (Barkwell, Purrfield, Snoutsy, Tuftly, Mewdle);
- 24 made-up products, six per category, priced in NZ$, some discounted, with sizes, colours and stock.

Product images are generated packaging illustrations (no real product photos) in `Frontend/public/images/products/`; products reference them as `/images/products/<name>.webp`, so they are served by the frontend. To regenerate them after changing `scripts/seed-data.js`, run `node scripts/generate-product-images.js` in `Backend/`. The logo and icons come from `generate-icons.js`, the banners and other illustrations from `generate-site-images.js`.

How the script behaves:

- It reads `MONGO_URI` from `Backend/.env` (an environment variable of the same name wins).
- Without `--confirm` it only prints the database host and name it would write to, and writes nothing. **Check the host before confirming**, especially if `.env` points at Atlas.
- Records are matched by title: running it again updates the demo records instead of duplicating them, and other products are left alone.
- With `ADMIN_EMAIL=you@example.com` it promotes that already registered account to admin (exit code 2 if no such user).

```bash
cd Backend
npm run seed                          # dry run
node scripts/seed.js --confirm        # write (same as: npm run seed -- --confirm)
ADMIN_EMAIL=you@example.com node scripts/seed.js --confirm
```

### Windows: from clone to seeded store

The steps below use **PowerShell**. Lines starting with `#` are comments.

1. Install the tools (once):
   - [Git for Windows](https://git-scm.com/download/win)
   - [Node.js 20 LTS](https://nodejs.org/) (includes npm)
   - A database: either [MongoDB Community Server](https://www.mongodb.com/try/download/community) installed as a Windows service (the default in the installer), or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

   Open a new PowerShell window afterwards and check: `node -v` and `git --version`.

2. Clone the project:
   ```powershell
   git clone https://github.com/hryy2/Pet-food-sales-website.git
   cd Pet-food-sales-website
   ```

3. Configure the backend:
   ```powershell
   cd Backend
   Copy-Item .env.example .env
   # Generate a JWT secret and copy the printed value:
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   notepad .env
   ```
   In Notepad set at least:
   - `MONGO_URI=mongodb://127.0.0.1:27017/lovepet` for a local MongoDB, or your Atlas string, e.g. `mongodb+srv://user:password@cluster0.xxxxx.mongodb.net/lovepet`
   - `JWT_SECRET=` the value you just generated

   Save and close Notepad.

4. Install the backend packages:
   ```powershell
   npm install
   ```
   If PowerShell says *running scripts is disabled on this system*, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once (answer `Y`), or use `npm.cmd` instead of `npm`.

5. Seed the demo data. First the dry run, and check the printed host and database name:
   ```powershell
   npm run seed
   ```
   Then write the data:
   ```powershell
   node scripts/seed.js --confirm
   ```
   It prints how many categories, brands and products were created. Running it again is safe and reports them as unchanged.

6. Start the backend (keep this window open):
   ```powershell
   npm run dev
   ```

7. In a **second** PowerShell window, go to the folder you cloned into and start the frontend:
   ```powershell
   cd Pet-food-sales-website\Frontend
   Copy-Item .env.example .env.local
   npm install
   npm start
   ```
   The store opens at http://localhost:3000. The homepage category buttons now lead to the matching products.

8. Optional, make yourself an admin: sign up on the site first, then run the seed again with `ADMIN_EMAIL` from a third PowerShell window (the server can keep running):
   ```powershell
   cd Pet-food-sales-website\Backend
   $env:ADMIN_EMAIL = "you@example.com"
   node scripts/seed.js --confirm
   Remove-Item Env:ADMIN_EMAIL
   ```
   In Command Prompt (cmd.exe) the same is `set ADMIN_EMAIL=you@example.com` followed by `node scripts\seed.js --confirm`. The new role applies from the next request.

## Testing

```bash
cd Backend && npm test     # downloads a MongoDB binary on first run (mongodb-memory-server)
cd Frontend && npm test
```

The backend suite also covers the product list filters (category, price, rating, discount) and the seed script. It covers authentication and authorization on every admin route, mass-assignment protection, the absence of password hashes in responses, the password-reset OTP flow, server-side order pricing with stock reservation and rollback, regex escaping, rating validation, error handling and CORS. CI runs both suites and the frontend production build on every push and pull request.

## Security notes
- Passwords are hashed with bcrypt and never returned by the API (`select: false` plus a `toJSON` transform).
- JWTs are rejected for blocked accounts and after a password change.
- Password-reset codes are generated with `crypto.randomInt`, stored as SHA-256 hashes, expire after 10 minutes, allow 5 attempts and are single-use. The API gives the same response whether or not an email is registered.
- Order totals and stock changes are computed on the server from database prices.
- User input used in regular expressions is escaped, and login, registration and password-reset endpoints are rate-limited.
