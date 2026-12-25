# GUIDER-LANKA

A Smart Digital Platform for Fair Allocation of Tour Guides in Sri Lanka.

## Overview

GUIDER-LANKA is a web-based platform that connects registered travel agencies with qualified tour guides in Sri Lanka. The system addresses the problem of unfair job distribution, favoritism, and underutilization of qualified professionals by implementing a smart, transparent allocation algorithm.

## Features

### For Tour Guides
- Fair job opportunities through unbiased algorithm
- Digital profile visible to all registered agencies
- Availability calendar to manage bookings
- Instant notifications for new job offers
- Growing reputation through job history

### For Travel Agencies
- Find verified guides in minutes not hours
- Filter by language, specialization, and district
- Transparent guide profiles and credentials
- Reduced manual work and phone calls
- Track all past and current tour allocations

### For Administrators
- Dashboard with statistics and charts
- Approve/reject guide and agency registrations
- Monitor all jobs, allocations, and fairness metrics
- Export reports in CSV format
- System health monitoring

## Tech Stack

### Frontend
- React.js with Vite
- Tailwind CSS
- Framer Motion for animations
- Lucide React for icons
- Recharts for charts
- React Router DOM v6
- React Hot Toast for notifications
- date-fns for date formatting

### Backend
- Node.js with Express.js
- Firebase Admin SDK
- CORS, Helmet, Rate Limiting
- Input validation

### Database & Auth
- Firebase Authentication (email/password)
- Firebase Firestore (NoSQL)
- Firebase Storage (photos/logos)

## Prerequisites

- Node.js v18+
- npm or yarn
- Firebase project (for production)

## Setup

### 1. Clone and Install

```bash
# Frontend setup
cd frontend
npm install

# Backend setup
cd backend
npm install
```

### 2. Environment Variables

#### Frontend
```bash
cp .env.example .env
# Fill in your Firebase configuration values
```

#### Backend
```bash
cd backend
cp .env.example .env
# Fill in your Firebase service account credentials
```

### 3. Firebase Setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication with Email/Password
3. Create Firestore database
4. Enable Storage
5. Download service account key for backend
6. Copy Firebase config for frontend

### 4. Run Development Servers

```bash
# Start frontend (from root)
npm run dev
# Frontend runs at http://localhost:5173

# Start backend (from backend/)
cd backend
npm run dev
# Backend runs at http://localhost:5000
```

### 5. Seed Data

The application includes pre-seeded test data. Login with:

**Admin Account:**
- Email: `admin@guiderlanka.lk`
- Password: `Admin@123`

### 6. API Endpoints

Base URL: `http://localhost:5000/api`

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register-guide` | POST | Register a new guide |
| `/api/auth/register-agency` | POST | Register a new agency |
| `/api/auth/login` | POST | Login |
| `/api/auth/me` | GET | Get current user |
| `/api/guides` | GET | List all guides |
| `/api/agencies` | GET | List all agencies |
| `/api/jobs` | GET/POST | List/Create jobs |
| `/api/allocations` | GET | List allocations |
| `/api/notifications` | GET | List notifications |
| `/api/admin/stats` | GET | Admin statistics |
| `/api/health` | GET | Health check |

## Architecture

### Fair Matching Algorithm

1. Filter guides by: approved status, availability
2. Check blocked dates and existing allocations for date conflicts
3. Filter by required languages and specializations
4. Sort by:
   - Lowest jobs completed (fairness priority)
   - Most matching languages
   - Same district preference
   - Highest rating

### Allocation Flow

1. Agency posts a tour requirement
2. System finds matching guides
3. Agency selects a guide
4. Guide receives notification
5. Guide accepts/rejects the offer
6. Agency marks tour as completed
7. Guide's job count updates automatically

## Project Structure

```
guider-lanka/
├── src/
│   ├── components/
│   │   ├── common/        # Reusable components
│   │   ├── forms/         # Form components
│   │   └── layout/        # Layout components
│   ├── pages/
│   │   ├── auth/          # Login, Register
│   │   ├── guide/         # Guide Dashboard
│   │   ├── agency/        # Agency Dashboard
│   │   └── admin/         # Admin Dashboard
│   ├── sections/          # Landing page sections
│   ├── services/          # API services, Mock DB
│   ├── hooks/             # Custom hooks
│   ├── types/             # TypeScript types
│   ├── context/           # Auth context
│   └── routes/            # Route definitions
├── backend/
│   ├── server/
│   │   ├── config/        # Firebase config
│   │   ├── controllers/   # Route controllers
│   │   ├── middleware/    # Auth, validation
│   │   ├── routes/        # API routes
│   │   ├── services/      # Matching algorithm
│   │   └── utils/         # Helpers
│   └── scripts/           # Seed scripts
└── dist/                  # Production build
```

## License

This project is built for academic purposes as a final year project.

## Contact

- Email: zameerramsi890@gmail.com
- Phone: +94 11 234 5678
- Location: Colombo, Sri Lanka
