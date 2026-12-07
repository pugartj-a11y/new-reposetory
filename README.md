# StudyFlow

A responsive study workspace built with semantic HTML, modern CSS and vanilla JavaScript. No build step is required; it runs from `index.html` and deploys to GitHub Pages.

## Features
- Responsive dashboard and weekly activity visualization
- Subject tracking and progress indicators
- Task planner with completion state
- Interactive flashcards
- Notes saved locally
- 25-minute focus timer
- Supabase Auth and per-user cloud sync\n- Row Level Security (RLS) for private study data\n- Browser cache for faster loading and offline continuity
- Mobile navigation and reduced-motion support
- GitHub Actions deployment workflow

## Run locally
Open `index.html` or use VS Code Live Server.

## Deploy
The included GitHub Actions workflow deploys on pushes to `main`. In repository Settings → Pages, select **GitHub Actions** as the source. The live URL appears in the workflow run.

## Structure
- `index.html` — application shell
- `assets/css/main.css` — design tokens, responsive layout and components
- `assets/js/app.js` — application entry and navigation
- `assets/js/core/store.js` — per-user local cache and Supabase persistence\n- `assets/js/core/supabase.js` — Supabase client\n- `assets/js/supabase-config.js` — public project URL and publishable key\n- `supabase/schema.sql` — database schema and RLS policies
- `assets/js/core/views.js` — screen rendering
- `assets/js/core/ui.js` — dialogs and notifications
- `assets/js/core/timer.js` — focus timer
- `.github/workflows/pages.yml` — deployment

## Privacy and AI
Study data is synced to the signed-in user's Supabase account and cached locally in the browser. Each user can access only their own row through Row Level Security (RLS). The browser uses a Supabase publishable key; never put a service-role or secret key in frontend code. A real AI provider is not configured. For a production AI connection, add a server-side API and keep keys in server environment variables — never in public frontend JavaScript.

## Figma
https://www.figma.com/design/rAjBZFsMXKRDyPxEJguvIp