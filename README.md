# SalesflowCRM

SalesflowCRM is a full-stack customer relationship management application for tracking leads, customers, products, sales, and revenue. The React interface communicates with a Node.js/Express API backed by PostgreSQL. Records are scoped to the signed-in account.

## Features

- Account registration and password-based login using bcrypt-hashed passwords and signed JWT sessions.
- Dashboard with revenue, sales, customer, lead conversion, pipeline, and product insights.
- Customer, lead, product, and category management with search and lead-stage filters.
- Convert leads to customers and record sales with server-calculated totals.
- Export customers, leads, and sales to Excel workbooks.
- PostgreSQL persistence with per-user data access controls.

## Technology

- **Frontend:** React, React Router, Vite, Recharts
- **Backend:** Node.js, Express 5
- **Database:** PostgreSQL (`pg`)
- **Security:** bcrypt, JWT, Helmet, CORS, rate limiting, parameterized SQL

## Backend architecture

The Express API follows a modular MVC structure:

- `src/routes` maps HTTP methods and paths to controller actions.
- `src/controllers` validates request input, coordinates application behavior, and formats responses.
- `src/models` contains PostgreSQL queries and persistence operations.
- `src/middleware` handles authentication, async errors, and API error responses.
- `src/config` initializes the database connection and schema; `src/utils` contains shared validation and error helpers.
- `src/app.js` composes middleware and routes, while `src/server.js` owns startup and graceful shutdown.

## Requirements

- Node.js 20.19+ (or 22.12+) and npm
- A PostgreSQL database (Neon is supported)

## Setup

### 1. Configure the API

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` and set the following values:

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
JWT_SECRET=use-a-random-secret-at-least-32-characters-long
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

Keep `.env` private; it is excluded from Git. Do not put production credentials in source code or commit them. Tables and indexes are initialized automatically when the API starts. The database connection must be reachable from the machine running the API.

Start the API in the `server` directory:

```bash
npm run dev
```

The API listens on `http://localhost:5000`. Its health endpoint is `http://localhost:5000/api/health`.

### 2. Start the frontend

In another terminal, from the repository root:

```bash
cd client
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to the backend, so the browser does not need a separate API URL. To change the proxy destination, set `API_PROXY_TARGET` before starting Vite.

### Production build

```bash
cd client
npm run build
```

Run the API with `cd server && npm start`. For deployment, serve the built frontend from a static host or configure the Express deployment/reverse proxy to serve the client and forward `/api` traffic. Configure `CLIENT_ORIGIN`, `DATABASE_URL`, and a strong `JWT_SECRET` for the deployment environment.

## API overview

All routes below require `Authorization: Bearer <token>` except registration, login, and health. JSON errors use an `error` property.

| Resource | Endpoints |
| --- | --- |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Dashboard | `GET /api/dashboard` |
| Categories | `GET/POST /api/categories`, `PUT/DELETE /api/categories/:id` |
| Customers | `GET/POST /api/customers`, `PUT/DELETE /api/customers/:id` |
| Leads | `GET/POST /api/leads`, `PUT/DELETE /api/leads/:id`, `PATCH /api/leads/:id/stage`, `POST /api/leads/:id/convert` |
| Products | `GET/POST /api/products`, `PUT/DELETE /api/products/:id` |
| Sales | `GET/POST /api/sales`, `DELETE /api/sales/:id` |
| Exports | `GET /api/export/customers`, `GET /api/export/leads`, `GET /api/export/sales` |

## Notes

- New registrations create independent user workspaces; demo credentials are not provided.
- The API never accepts a user ID from the browser to choose a workspace; it derives the account from the verified session token.
- Use HTTPS and a managed secret store for public production deployments.
