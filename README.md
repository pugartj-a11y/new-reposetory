# StudyFlow

A responsive study workspace built with semantic HTML, modern CSS and vanilla JavaScript. No build step is required; it runs from `index.html` and deploys to GitHub Pages.

## Features
- Responsive dashboard and weekly activity visualization
- Subject tracking and progress indicators
- Task planner with completion state
- Interactive flashcards
- Notes and study progress saved per account
- 25-minute focus timer
- Supabase Auth and per-user cloud sync
- Row Level Security (RLS) for private study data
- Browser cache for faster loading and offline continuity
- Mobile navigation and reduced-motion support
- GitHub Actions deployment workflow

## Run locally
Serve the project over HTTP (ES modules and Supabase Auth do not work reliably from a `file://` URL). For example, use VS Code Live Server or run `python -m http.server 3000` from the repository root, then open `http://localhost:3000`.

## Deploy
The included GitHub Actions workflow deploys on pushes to `main`. In repository Settings → Pages, select **GitHub Actions** as the source. The live URL appears in the workflow run.

## Structure
- `index.html` — application shell
- `assets/css/main.css` — design tokens, responsive layout and components
- `assets/js/app.js` — application entry and navigation
- `assets/js/core/store.js` — per-user local cache and Supabase persistence
- `assets/js/core/supabase.js` — Supabase client
- `assets/js/supabase-config.js` — public project URL and publishable key
- `supabase/schema.sql` — database schema and RLS policies
- `assets/js/core/views.js` — screen rendering
- `assets/js/core/ui.js` — dialogs and notifications
- `assets/js/core/timer.js` — focus timer
- `.github/workflows/pages.yml` — deployment

## Supabase Auth URL configuration
After the site is deployed, open Supabase Dashboard → Authentication → URL Configuration. Set the Site URL to the deployed app URL and add the deployed app URL (including its `/**` path pattern) to Redirect URLs. For local testing on port 3000, allow `http://localhost:3000/**` (or use the matching port if your development server uses a different one). The app opens without an email or password screen. It creates a Supabase anonymous session automatically for cloud sync. In Supabase Dashboard → Authentication → Sign In / Providers, enable **Allow anonymous sign-ins**. Anonymous users are isolated by the existing per-user Row Level Security policies. If Supabase is unavailable or not configured, the app continues in browser-local mode. Anonymous sessions are tied to the current browser and are not a recoverable account.

## Privacy and AI
Study data is synced to the signed-in user's Supabase account and cached locally in the browser. Each user can access only their own row through Row Level Security (RLS). The browser uses a Supabase publishable key; never put a service-role or secret key in frontend code. A real AI provider is not configured. For a production AI connection, add a server-side API and keep keys in server environment variables — never in public frontend JavaScript.

## Figma
https://www.figma.com/design/rAjBZFsMXKRDyPxEJguvIp
