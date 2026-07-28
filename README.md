# Screenshot Dump Gallery

Private single-owner web app for bulk-dumping phone screenshots with tagging support.

## Stack
- **Frontend**: React + Vite (static SPA)
- **Backend/DB**: Supabase (Postgres + Auth + Storage)
- **Hosting**: Netlify

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. In the SQL Editor, run the contents of `supabase-schema.sql`.
3. In Storage, create a **public** bucket named `screenshots`.
4. In the SQL Editor, run the contents of `supabase-storage-policies.sql`.
5. In Authentication > Settings, disable email confirmation (for simpler v1 auth).

### 3. Configure environment
Copy `.env.example` to `.env` and fill in your Supabase project URL and anon key:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Run locally
```bash
npm run dev
```

### 5. Deploy to Netlify
1. Push this repo to GitHub.
2. Connect the repo in Netlify.
3. Set build command: `npm run build`, publish directory: `dist`.
4. Add environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) in Netlify's site settings.
5. Deploy triggers automatically on push.

## First Use
1. Visit the app and click "Sign up" to create the owner account.
2. After the first user is created, all further signups are permanently blocked.

## Features
- **Bulk Upload**: Select hundreds of files, converts to WebP, deduplicates by SHA-256 hash, uploads concurrently (3 at a time).
- **Gallery**: Infinite-scroll grid, "Untagged" filter for working through backlog.
- **Tagging**: Click any image to add/remove tags with autocomplete. New tags created inline.
- **Search**: Multi-tag intersection search (images matching ALL selected tags).
- **Tags Management**: View all tags with image counts, delete tags.
