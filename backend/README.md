# FreshCart Backend (`backend/`)

Node.js + Express.js REST API layer (Controller → Service → Repository architecture) connecting FreshCart (`frontend/`) to **Supabase PostgreSQL** (`supabase/`).

## Quick Setup

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Fill `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from **Supabase Dashboard → Project Settings → API**.
3. Install dependencies and run:
   ```powershell
   npm install
   npm run dev
   ```
4. Verify at `http://localhost:5000/api/health`.
