# PaisaTrack — Multi-User Personal Finance Web App

PaisaTrack is a multi-user personal finance web application built with **React + TypeScript + Tailwind CSS + Recharts**, supporting **Supabase Auth + PostgreSQL (with Row Level Security)** for public online deployment (e.g., on **Vercel**), as well as an automatic **local SQLite + Express** mode for offline development.

## Publishing PaisaTrack Online (Shareable Website Link)

Follow these beginner-friendly steps to publish PaisaTrack on a live URL that you can share with friends and family:

### Step 1: Create a Free Supabase Project (Database + Authentication)
1. Go to [https://supabase.com](https://supabase.com) and create a free account / project (e.g., `paisatrack`).
2. In your Supabase project, open **SQL Editor** in the left sidebar.
3. Open [`supabase/schema.sql`](supabase/schema.sql) from this folder, copy the entire SQL script, paste it into the SQL Editor, and click **Run**.
   - This creates your `profiles`, `transactions`, `category_budgets`, `recurring_transactions`, and `savings_goals` tables.
   - It enables strict **Row Level Security (RLS)** so every user can only view, edit, and delete their own records.
   - It creates a trigger so every new user starts with a clean `₹0` dashboard and `onboarding_completed = false`.
4. (Recommended for instant onboarding) In Supabase **Authentication -> Providers -> Email**, decide whether you want email confirmation on or off. Turning **Confirm email** off lets new users sign up and enter onboarding immediately.
5. Go to **Project Settings -> API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon public** key (`VITE_SUPABASE_ANON_KEY`)
   > **Security warning:** Never copy or expose the `service_role` secret key in frontend code or Vercel `VITE_*` variables.

### Step 2: Deploy to Vercel (Free Public Website URL)
1. Push this project folder to a GitHub repository (make sure `.env.local`, `node_modules/`, and `data/` are ignored via `.gitignore`).
2. Go to [https://vercel.com](https://vercel.com), click **Add New -> Project**, and import your GitHub repository.
3. Keep the framework preset as **Vite** (`Build Command`: `npm run build`, `Output Directory`: `dist`).
4. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key
5. Click **Deploy**.
6. Once deployed, Vercel gives you a shareable HTTPS link (e.g., `https://paisatrack.vercel.app`). In Supabase **Authentication -> URL Configuration**, add your Vercel URL to **Site URL** and **Redirect URLs**.

### Running Locally on Windows
```powershell
cd "c:\Users\varsh\Downloads\expense tracker"
npm.cmd install
npm.cmd run dev
```
Open **http://localhost:5173/** in your browser.
