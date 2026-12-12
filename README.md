Here’s a shorter, simpler version—still professional, but more like a student portfolio project:

````markdown
<div align="center">

# SalesFlowCRM

A full-stack CRM application built with the PERN stack to manage customers, leads, products, categories, and sales.

**React · Express · PostgreSQL · Node.js**

</div>

## About

SalesFlowCRM is a full-stack web application that keeps common sales and customer management tasks in one place. It includes secure authentication, protected routes, a dashboard with charts, and modules for managing CRM data.

This project was built to practice full-stack development, REST API design, authentication, and PostgreSQL database operations.

## Features

- User registration and login with JWT authentication
- Password hashing using bcrypt
- Protected frontend routes and API endpoints
- Customer and lead management
- Product and category management
- Sales tracking and data export
- Dashboard statistics and charts
- Responsive interface built with React
- Security middleware, validation, and rate limiting

## Tech Stack

**Frontend:** React, Vite, React Router, Recharts  
**Backend:** Node.js, Express.js  
**Database:** PostgreSQL  
**Authentication:** JWT, bcryptjs  
**Deployment:** Vercel

## Project Structure

```text
SalesFlowCRM/
├── client/                 # React frontend
│   ├── src/
│   │   ├── api/            # API configuration
│   │   ├── components/     # Reusable components
│   │   ├── context/        # Authentication context
│   │   ├── pages/          # Application pages
│   │   └── utils/
│   └── package.json
│
├── server/                 # Express backend
│   ├── api/                # Vercel serverless entry point
│   ├── src/
│   │   ├── config/         # Database and auth configuration
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Auth and error middleware
│   │   ├── models/         # Database queries
│   │   ├── routes/         # API routes
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/SalesFlowCRM.git
cd SalesFlowCRM
```

### 2. Install dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 3. Configure environment variables

Create `server/.env`:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:password@localhost:5432/salesflowcrm
JWT_SECRET=your-long-random-secret
CLIENT_ORIGIN=http://localhost:5173
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Add any other variables required by your configuration files. Never commit `.env` files or put secrets in `VITE_` variables.

### 4. Set up the database

Create a PostgreSQL database named `salesflowcrm`, then apply your schema, migrations, or initialization process. Make sure `DATABASE_URL` points to the correct database.

### 5. Run the application

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Open:

- **Client:** http://localhost:5173
- **API:** http://localhost:5000
- **Health check:** http://localhost:5000/api/health

## Available Scripts

### Client

```bash
npm run dev       # Start development server
npm run build     # Create production build
npm run preview   # Preview production build
npm run lint      # Run ESLint
```

### Server

```bash
npm run dev       # Start server in watch mode
npm start         # Start server normally
```

## API Routes

| Module | Endpoint |
|---|---|
| Authentication | `/api/auth` |
| Health | `/api/health` |
| Categories | `/api/categories` |
| Customers | `/api/customers` |
| Leads | `/api/leads` |
| Products | `/api/products` |
| Sales | `/api/sales` |
| Dashboard | `/api/dashboard` |
| Export | `/api/export` |

## Deployment

This project can be deployed as two separate Vercel projects:

1. Create a hosted PostgreSQL database using a provider such as Neon or Supabase.
2. Deploy the **server** with Root Directory set to `server`.
3. Add `DATABASE_URL`, `JWT_SECRET`, `CLIENT_ORIGIN`, and any other required server variables.
4. Deploy the **client** with Root Directory set to `client`.
5. Set `VITE_API_URL` to your deployed API URL.
6. Set `CLIENT_ORIGIN` on the server to your deployed client URL.
7. Redeploy both projects after changing environment variables.

## Author

**Your Name**  
GitHub: [@your-username](https://github.com/your-username)

## License

This project is currently unlicensed. Add a `LICENSE` file if you want to specify how others may use or modify it.
````