# Sweety Frontend Client 

Next.js 15 client application for the Sweety Blood Glucose Tracker.

## Prerequisites
* Node.js v20+
* pnpm v9+

## Setup & Running
```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment variables
# Copy .env.example to .env and adjust NEXT_PUBLIC_API_URL if needed
cp .env.example .env

# 3. Start development server
pnpm dev

# 4. Run tests
pnpm test
```

## Main Routes
* `/` – Patient login
* `/signup` – New patient registration with OTP verification
* `/dashboard` – Today's summary, quick stats, chart visualizations
* `/readings` – Add, edit, filter, delete glucose readings with CSV/PDF export
* `/reports` – Daily, month-to-date, and previous-month trend analyses
* `/profile` – Personal details, avatar upload, emergency doctor contact
