# Birthday Surprise 🎂

Create a birthday wish, get a shareable link, and when the receiver opens it a confetti + animation surprise plays.

## Setup
1. `npm install`
2. Create a project at supabase.com, then run `supabase/schema.sql` in the SQL Editor.
3. Put your keys in `.env.local` (Project Settings > API):
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ```
4. `npm run dev`

## Deploy (Vercel)
Push to GitHub, import in Vercel, add the same two env variables, deploy.
`vercel.json` makes `/wish/:id` links work on refresh.