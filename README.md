# Hackathon to DevOps & Cloud Engineering Bootcamp (landing page)

36 days: 6 days Hackathon & Product Development, followed by 30 days DevOps & Cloud Engineering. Live online evening sessions.

React + TypeScript + Vite + Tailwind CSS + Framer Motion + Lucide.

## Run locally
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # type-check + production build into dist/
    npm run preview

## Edit content
- `src/config.ts` – registration URL (used by every Register button), LinkedIn/GitHub/email links (empty = hidden), nav, free-demo settings and chapters.
- `src/components/Sections.tsx` – technologies, project steps, benefits, pricing, FAQ text.
- Instructor photo: put `public/instructor.jpg` and swap the placeholder in `Instructor` (comment marks the spot).
- `public/privacy.html`, `public/terms.html` – draft pages; review before launch.

## Free demo class (preview video, free registration, `/demo`)
Full setup, Apps Script deployment, video instructions, local testing and checklist: **[docs/DEMO_SETUP.md](docs/DEMO_SETUP.md)**.

    npm run test:api   # automated checks of apps-script/Code.gs logic
    npm run demo:api   # local stand-in API on :8787 (set VITE_DEMO_API_URL=http://localhost:8787)

Public config lives in `.env.example` (copy to `.env.local`). Never put secrets in `VITE_` variables.

## Deploy on Vercel
1. Push to GitHub. 2. Vercel → Add New Project → import repo.
3. Framework: Vite (build `npm run build`, output `dist`). 4. Add the env vars from `.env.example`. 5. Deploy.
Afterwards add an absolute `og:image` URL to `index.html` once you have a domain.

## Hero image
The hero uses a drawn illustration. To replace it with your own image, see `docs/HERO_IMAGE.md` (just add `public/hero.jpg`).
