# Sweety – Blood Glucose Tracker 

A full-stack web application designed for diabetic and pre-diabetic patients and their healthcare providers. It enables tracking daily blood glucose readings, monitoring trends (daily, month-to-date, previous month), managing medication and doctor appointments, and generating PDF medical reports.

---

## 🛠 Tech Stack

* **Frontend:** Next.js (App Router), React 19, TypeScript, Tailwind CSS, Recharts, Lucide React, jsPDF
* **Backend:** Node.js, Express 5, TypeScript, TypeORM, Zod, BullMQ, ioredis, Nodemailer, Multer
* **Database & Storage:** PostgreSQL (Supabase or Local), Supabase Storage (avatars), Redis (cache & background jobs)
* **Testing:** Jest + React Testing Library (Frontend), Node.js Test Runner + tsx (Backend)
* **DevOps:** Docker, Docker Compose

---

## 🚀 1. Installation

### Prerequisites
* **Node.js**: v20 or higher
* **pnpm**: v9 or higher (`npm install -g pnpm`)
* **Docker & Docker Compose** (optional for local database & Redis)

### Clone the Repository
```bash
git clone <repository-url>
cd sweety-blood-glucose-tracker
```

### Install Dependencies
Install dependencies for both frontend and backend:

```bash
# Backend installation
cd sweety-backend
pnpm install

# Frontend installation
cd ../sweety-frontend
pnpm install
```

---

## 🗄 2. Database Setup

The backend utilizes **PostgreSQL** configured via **TypeORM**. TypeORM has schema synchronization enabled in `development` mode (`synchronize: true`), meaning all database tables (`users`, `readings`, `otp_tokens`, `notifications`) are automatically generated and synchronized on server startup.

### Option A: Using Supabase (Recommended / Default)
1. Copy the example environment file:
   ```bash
   cd sweety-backend
   cp .env.example .env
   ```
2. In `.env`, provide your Supabase PostgreSQL connection string:
   ```env
   DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres
   SUPABASE_URL=https://[YOUR-PROJECT-REF].supabase.co
   SUPABASE_KEY=[YOUR-SUPABASE-SERVICE-KEY]
   SUPABASE_BUCKET=avatars
   ```

### Option B: Using Local Docker PostgreSQL & Redis
If you prefer running a local database without external dependencies:
```bash
# From the project root
docker compose up -d postgres redis
```
This runs PostgreSQL on port `5432` (`sweety_db`) and Redis on port `6379`. Configure your `sweety-backend/.env` with:
```env
DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/sweety_db
REDIS_HOST=localhost
REDIS_PORT=6379
```

---

## 💻 3. Running Server, Client, and Full Stack

### Run Backend Server
```bash
cd sweety-backend
pnpm dev
```
* Backend API starts at: `http://localhost:5000`
* Health check: `http://localhost:5000/api/health`

### Run Frontend Client
```bash
cd sweety-frontend
pnpm dev
```
* Frontend client starts at: `http://localhost:3000`

### (Alternative) Run Everything via Docker Compose
To run all services (PostgreSQL, Redis, Backend, Frontend) with one command:
```bash
docker compose up --build
```

---

## 🧪 4. Running Tests

Both frontend and backend include automated test suites.

### Frontend Unit & Component Tests
Tests modal interactions, form validation, error states, and reading management using Jest and React Testing Library:
```bash
cd sweety-frontend
pnpm test
```

### Backend Unit Tests
Tests domain validators, password policy rules, and business logic using Node's native test runner with `tsx`:
```bash
cd sweety-backend
pnpm test
```

---

## 📝 5. Notes

### Assumptions
1. **Glucose Value Boundaries:** Blood glucose values are constrained between **40 mg/dL** (severe hypoglycemia threshold) and **600 mg/dL** (extreme hyperglycemia / glucometer upper limit).
2. **Measurement Timings:** Standard clinical categories are tracked: *Fasting*, *Before Meal*, *Post Meal* (1-2 hours after food), and *Bedtime*.
3. **Password Security Policy:** Passwords must be exactly 10 characters—accepting either a registered 10-digit mobile number or a 10-character strong password containing at least 1 uppercase letter, 1 digit, and 1 special symbol.
4. **Data Privacy & Multi-tenancy:** All glucose readings, profile details, and doctor contacts are strictly scoped to the authenticated patient's JWT token `userId`.
5. **Background Workers & Caching:** Redis and BullMQ manage asynchronous background email dispatch (OTP notifications, password resets). If Redis is unreachable in local dev, graceful fallback handling prevents request blocking.

### What Could Be Improved With More Time
* **Continuous Glucose Monitor (CGM) Integration:** Direct Bluetooth / NFC or API sync with Abbott FreeStyle Libre and Dexcom continuous monitoring sensors.
* **End-to-End (E2E) Testing:** Integration tests with Playwright or Cypress covering end-to-end authentication flows, doctor sharing, and PDF export download.
* **Real-time Push Notifications:** WebSockets / Web Push for critical hypo/hyperglycemic alerts to emergency contacts and connected physicians.
* **HbA1c Estimation & AI Insights:** Predictive analytics calculating estimated HbA1c from 30/90-day glucose trends and pattern detection (e.g. dawn phenomenon).
* **Automated CI/CD Pipeline:** GitHub Actions workflow executing linting, TypeScript compilation checks, Docker container builds, and test runs on every pull request.

If time permits, I would like to extend the existing Sweety Blood Glucose Tracker by implementing:

1.Admin Management System

** Admin login and dashboard.
** Manage doctors and patients.
** Monitor appointments and overall activities.

2.Doctor Management System

** Individual doctor login.
** Doctor dashboard.
** View and manage assigned patients.
** Access patient blood glucose readings and reports.
** Manage consultation appointments.

3.Enhanced Patient Management

** Doctor consultation and appointment booking.
** View assigned doctor details.
** Track appointment history.