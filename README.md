<div align="center">

# ✈️ Plan2Go
### Budget-Friendly Travel Planner

*Plan multi-day itineraries, track budgets, check weather, and export your trip — all in one place.*

[![CI/CD](https://github.com/hdq4ch/PLAN2GO/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/hdq4ch/PLAN2GO/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-20-green.svg)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-green.svg)](https://mongodb.com)

</div>

---

## 🗂️ Table of Contents
- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [API Reference](#-api-reference)
- [Environment Variables](#-environment-variables)
- [Docker Deployment](#-docker-deployment)
- [CI/CD Pipeline](#-cicd-pipeline)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🗺️ **Trip Planner** | Create multi-day itineraries with daily stops and transport modes |
| 💰 **Budget Tracker** | Add expenses by category (lodging, food, transport, activities) |
| 📊 **Dashboard** | Pie/bar charts for spending breakdown, progress bars, daily totals |
| 🌤️ **Weather Forecast** | 5-day OpenWeatherMap forecast cached in Redis (1hr TTL) |
| 📄 **PDF Export** | Download styled itinerary PDF with budget summary |
| 🔗 **Share Links** | Generate public share links for trips |
| 👤 **Auth** | JWT + Refresh tokens, Google OAuth 2.0 |
| 🛡️ **RBAC** | Traveler / Admin roles with protected admin panel |
| 📧 **Alerts** | Email alert when budget reaches 90% |
| 🌐 **Currency** | Multi-currency expense tracking with USD normalization |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│         Client  —  React 18 + Vite + Tailwind        │
│  Auth Pages │ Trip Planner │ Budget Dashboard │ Admin │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│       Auth Layer  —  JWT + bcrypt + Google OAuth     │
│  JWT Middleware │ RBAC Middleware │ Passport.js       │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│    API Gateway  —  Express.js + Helmet + Rate Limit  │
│  /auth │ /trips │ /budget │ /weather │ /admin        │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│           Service Layer  —  Business Logic           │
│  TripService │ BudgetService │ WeatherService │ Auth │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│     Database  —  MongoDB Atlas + Mongoose ODM        │
│    Users │ Trips (Days→Stops) │ Budgets              │
│                  Redis Cache (Weather 1hr)            │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│          External Integrations                       │
│  OpenWeatherMap │ Google OAuth │ Cloudinary │ SMTP   │
└─────────────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

**Backend**
- Node.js 20 + Express.js
- MongoDB 7 + Mongoose ODM
- Redis 7 (weather caching)
- Passport.js (JWT + Google OAuth 2.0)
- PDFKit, Nodemailer, bcryptjs

**Frontend**
- React 18 + Vite
- Tailwind CSS (dark glassmorphism theme)
- React Query (server state)
- Recharts (budget charts)
- React Leaflet (interactive maps)
- React Hook Form

**DevOps**
- Docker + Docker Compose
- GitHub Actions CI/CD
- Railway (backend), Vercel (frontend)
- Winston logging, Sentry errors

---

## 📁 Project Structure

```
plan2go/
├── backend/
│   ├── src/
│   │   ├── config/          # db, redis, passport
│   │   ├── controllers/     # authController, tripController, budgetController, weatherController, adminController
│   │   ├── middleware/      # auth, rbac, rateLimiter, errorHandler, validators
│   │   ├── models/          # User, Trip, Budget
│   │   ├── routes/          # authRoutes, tripRoutes, budgetRoutes, weatherRoutes, adminRoutes
│   │   ├── services/        # AuthService, TripService, BudgetService, WeatherService
│   │   ├── utils/           # AppError, catchAsync, logger, pdfGenerator, emailService, currencyConverter
│   │   ├── app.js
│   │   └── server.js
│   ├── __tests__/           # auth.test.js, trips.test.js, budget.test.js
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Login, Register, Dashboard, TripPlanner, BudgetDashboard, Admin, SharedTrip
│   │   ├── services/        # api.js (Axios + auto-refresh)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   └── package.json
├── .github/
│   └── workflows/ci-cd.yml
├── docker-compose.yml
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- MongoDB Atlas account (or local MongoDB)
- Redis (local or Upstash)

### 1. Clone the repository
```bash
git clone https://github.com/hdq4ch/PLAN2GO.git
cd PLAN2GO
```

### 2. Backend setup
```bash
cd backend
cp .env.example .env
# Fill in your .env values (MongoDB URI, JWT secrets, etc.)
npm install
npm run dev
```

### 3. Frontend setup
```bash
cd frontend
npm install
npm run dev
```

App runs at:
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

---

## 📡 API Reference

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register new user |
| POST | `/api/auth/login` | — | Login, receive JWT |
| POST | `/api/auth/refresh` | Cookie | Rotate refresh token |
| POST | `/api/auth/logout` | ✓ | Revoke token |
| GET | `/api/auth/me` | ✓ | Get current user |
| GET | `/api/auth/google` | — | Initiate Google OAuth |

### Trips
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/trips` | ✓ | List user trips (paginated) |
| POST | `/api/trips` | ✓ | Create trip |
| GET | `/api/trips/:id` | ✓ | Get trip detail |
| PUT | `/api/trips/:id` | ✓ | Update trip |
| DELETE | `/api/trips/:id` | ✓ | Delete trip |
| POST | `/api/trips/:id/days/:day/stops` | ✓ | Add stop |
| DELETE | `/api/trips/:id/days/:day/stops/:stopId` | ✓ | Remove stop |
| POST | `/api/trips/:id/share` | ✓ | Generate share link |
| POST | `/api/trips/:id/clone` | ✓ | Clone trip |
| GET | `/api/trips/:id/export` | ✓ | Download PDF |
| GET | `/api/trips/shared/:token` | — | View public trip |

### Budget
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/budget/:tripId` | ✓ | List expenses |
| POST | `/api/budget/:tripId` | ✓ | Add expense |
| GET | `/api/budget/:tripId/summary` | ✓ | Full budget summary |
| GET | `/api/budget/:tripId/daily` | ✓ | Daily breakdown |
| GET | `/api/budget/:tripId/categories` | ✓ | Category totals |
| DELETE | `/api/budget/expense/:id` | ✓ | Delete expense |

### Weather & Admin
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/weather?city=Paris` | ✓ | Current weather |
| GET | `/api/weather/forecast?city=Paris` | ✓ | 5-day forecast |
| GET | `/api/admin/stats` | Admin | Platform stats |
| GET | `/api/admin/users` | Admin | List all users |
| PATCH | `/api/admin/users/:id/ban` | Admin | Ban user |
| PATCH | `/api/admin/users/:id/role` | Admin | Change role |
| GET | `/api/admin/trips` | Admin | All trips |

---

## ⚙️ Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

```env
MONGO_URI=mongodb+srv://...
JWT_SECRET=...
REFRESH_TOKEN_SECRET=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
REDIS_URL=redis://localhost:6379
OPENWEATHER_API_KEY=...
CLOUDINARY_CLOUD_NAME=...
SMTP_USER=...
SMTP_PASS=...
```

---

## 🐳 Docker Deployment

```bash
# Copy and configure env
cp backend/.env.example backend/.env

# Build and run all services
docker-compose up --build -d

# View logs
docker-compose logs -f backend
```

Services:
- MongoDB: `localhost:27017`
- Redis: `localhost:6379`
- API: `localhost:5000`
- Frontend: `localhost:80`

---

## 🔄 CI/CD Pipeline

GitHub Actions workflow (`.github/workflows/ci-cd.yml`):

```
Push to main
    │
    ├── test-backend  (Jest + MongoDB + Redis service containers)
    ├── test-frontend (ESLint + Vite build)
    │
    └── [on success]
        ├── Build & push Docker images → GitHub Container Registry
        ├── Deploy backend → Railway
        └── Deploy frontend → Vercel
```

### Required GitHub Secrets
| Secret | Description |
|---|---|
| `RAILWAY_TOKEN` | Railway deployment token |
| `VERCEL_TOKEN` | Vercel API token |
| `VERCEL_ORG_ID` | Vercel org ID |
| `VERCEL_PROJECT_ID` | Vercel project ID |

---

## 📄 License

MIT © 2026 [hdq4ch](https://github.com/hdq4ch)

---

<div align="center">
  <p>Built with ❤️ using the MERN stack</p>
  <p>⭐ Star this repo if it helped you!</p>
</div>
