# Kitchen Ledger

Meal tracker with email/password sign-in, an ID on your profile, and a database that keeps every ticked meal against its date. Use the calendar, month stats and CSV export to keep a monthly record.

Files: `index.html`, `styles.css`, `app.js`, `supabase-migration-create-meal-logs.sql`, `build.mjs`, `vercel.json`, `package.json`, `.env.example`.

## Database (already set up)
The project "ayjic's Project" (`stxivetpylnxfykmchle`, eu-west-1) has the `meal_logs` table with Row Level Security, so each person only sees their own rows. The SQL that created it is saved in `supabase-migration-create-meal-logs.sql`. Your project URL and publishable key are in `.env` (git-ignored) and `.env.example`; they are public values, never use the secret or service_role key here.

After deploying, in the Supabase dashboard open Authentication > URL Configuration and set Site URL to your Vercel address. Under Authentication > Providers > Email, "Confirm email" is your choice: on means new accounts must click an emailed link before signing in.

## Run locally
```
npm install
npm run dev              # builds and serves http://localhost:3000
```

## Deploy to Vercel
Push this folder to GitHub (files at the repo root), import it in Vercel, then add two Environment Variables before deploying: `SUPABASE_URL` and `SUPABASE_ANON_KEY` (copy both from `.env.example`). Deploy. Vercel runs `npm run build` and serves `dist/`.

## Notes
- Passwords are handled entirely by Supabase Auth. This site never sees or stores them.
- The anon key is public by design; Row Level Security in `supabase-migration-create-meal-logs.sql` is what protects the data.
- Your ID is saved on your account at sign-up and shown on the dashboard. Sign in with email and password.
