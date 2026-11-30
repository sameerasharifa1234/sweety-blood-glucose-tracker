# Sweety Backend API 

Clean Architecture Express API for the Sweety Blood Glucose Tracker.

## Prerequisites
* Node.js v20+
* pnpm v9+
* PostgreSQL (Local or Supabase)
* Redis (Optional for email queues and caching)

## Setup & Running
```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment
# Copy .env.example to .env and configure your database credentials
cp .env.example .env

# 3. Start development server (TypeORM automatically syncs schema)
pnpm dev

# 4. Run tests
pnpm test

# 5. Build for production
pnpm build
pnpm start
```
