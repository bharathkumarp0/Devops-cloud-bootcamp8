# Free Demo: setup, deployment and testing guide

## 1. How it works

```
Landing page ── public preview video (no sign-up) ──┐
        │                                           │
        ▼                                           │
 "Register Free & Unlock Full Demo" (modal form)    │
        │  POST (JSON as text/plain)                │
        ▼                                           │
 Google Apps Script web app  ──►  private Google Sheet (row saved + read back)
        │  returns a signed token ONLY after the row is saved
        ▼
 Browser stores the token, goes to /demo
        │  POST {action:"verify", token}
        ▼
 Apps Script checks signature + expiry + "Demo access status"
        │  returns the full-demo video URL ONLY to verified students
        ▼
 /demo plays the full video → "Enquire About Joining for ₹999" → your existing Google Form
```

Registration on the site is the free-demo registration. After a student registers, every Register button becomes "Pay & Book Your Seat" (see `src/lib/payment.ts` for the Razorpay integration point). The Google Form is no longer used.

## 2. What changed in the project

| File | Change |
|---|---|
| `src/components/DemoPreview.tsx` | NEW. Section right after the Hero (`#demo-preview`). |
| `src/components/VideoPlayer.tsx` | NEW. Click-to-load player: mp4/webm, YouTube (privacy-enhanced domain) or Vimeo. 16:9. |
| `src/components/RegistrationModal.tsx` | NEW. Accessible modal + reusable form (validation, loading/error states, consent, honeypot, duplicate-submit lock). |
| `src/components/DemoPage.tsx` | NEW. The `/demo` page (loaded lazily). |
| `src/lib/demoApi.ts` | NEW. Validation, API calls, token storage. |
| `src/config.ts` | Added "Free Demo" nav item, `DEMO` settings, `DEMO_CHAPTERS`. Existing values untouched. |
| `src/main.tsx` | Tiny pathname check: `/demo` → DemoPage, everything else → App. No router dependency. |
| `src/App.tsx` | Renders `<DemoPreview />` after `<Hero />`. |
| `src/components/Hero.tsx` | Added the "Watch Free Practical Demo" button. |
| `src/components/Footer.tsx` | Optional `base` prop so footer links work from `/demo`. |
| `public/privacy.html` | Expanded (data collected, purpose, Google Sheets, deletion, follow-up). |
| `public/DevOps-Cloud-Bootcamp-Syllabus.pdf` | Your final brochure + curriculum PDF, used for the syllabus download. |
| `vercel.json` | Makes refresh on `/demo` work; sends `noindex` for `/demo`. |
| `apps-script/Code.gs`, `appsscript.json` | The backend. |
| `scripts/*`, `.env.example`, `docs/` | Local testing tools, public config template, this guide. |

No new npm dependencies were added.

## 3. Google Sheet + Apps Script setup (about 10 minutes)

1. Create a **new, private** Google Sheet (or use the spreadsheet that holds your Google Form responses; the script adds its own tab named `Demo Registrations`). Do not share it publicly.
2. In the sheet: **Extensions → Apps Script**. Replace the contents of `Code.gs` with `apps-script/Code.gs` from this project.
3. (Recommended) **Project Settings → Show "appsscript.json" manifest file in editor**, then paste `apps-script/appsscript.json`. This sets the timezone to Asia/Kolkata and the web-app access.
4. Select the function **`setup`** and click **Run**. Approve the permission prompt. Google shows "Google hasn't verified this app" because it is your own script: click **Advanced → Go to (project name) (unsafe) → Allow**. The permission needed is "see, edit, create and delete your spreadsheets" (the script only touches the sheet it is attached to).
   `setup` creates the sheet tab with the 17 columns, dropdowns for the status columns, plain-text formatting, and generates a random `TOKEN_SECRET`.
5. **Project Settings → Script properties → Add**:
   - `DEMO_VIDEO_URL` = the **https** link of your full demo video (see section 6). Leave it out until the video is ready; `/demo` then shows "being added".
   - `TOKEN_TTL_HOURS` = optional, how long access lasts (default 12).
6. **Deploy → New deployment → type: Web app**. Execute as: **Me**. Who has access: **Anyone**. Click **Deploy** and copy the **Web app URL** (ends in `/exec`).
7. Put that URL in `VITE_DEMO_API_URL` (section 5).
8. Whenever you change `Code.gs`: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. The URL stays the same. Changing Script properties does not need a redeploy.

### Sheet columns

`Registration ID` · `Registration timestamp` · `Student name` · `Email` · `WhatsApp` · `College` · `Graduation year` · `Registration source` (always `Website Demo`) · `Consent status` · `Consent timestamp` · `Demo access status` (`Granted`/`Revoked`) · `Demo watched status` · `Interest status` · `Follow-up status` · `Payment status` · `Enrollment status` · `Remarks`

New rows are written with: access `Granted`, watched `Unknown`, interest `Unknown`, follow-up `Pending`, payment `Not paid`, enrollment `Not enrolled`. **Demo watched status stays `Unknown`**: the site does not track playback, so it never claims a student watched. Update the status columns by hand as you follow up. Set `Demo access status` to `Revoked` to cut off someone's access immediately.

## 4. Demo access verification: what it does and does not protect

- A token is `registrationId.expiry.signature` (HMAC-SHA256 with a secret that exists only in Script Properties). It is issued **only after the server has saved the row and read it back**.
- `/demo` calls the server on every load. The server checks the signature, expiry and that the row still says `Granted`. A failed or unreachable check never unlocks the page.
- The full video URL is **not in the website code or on the landing page**. The server returns it only to verified students.
- The token is kept in the browser's local storage for convenience (so a student can come back within the expiry). That is not the security: the server decides every time. Direct visits to `/demo`, forged tokens and expired tokens all land on the registration form.
- **Honest limit:** once a registered student has the video link, they can share it. If you host the video as an *unlisted* YouTube/Vimeo link, anyone with the link can watch. For real protection you would need a host that issues expiring signed URLs (for example Vimeo/Cloudflare Stream/Mux with signed playback) and a small extension to `Code.gs` to mint them. For a free lead-generation demo, the unlisted-link approach is a common and reasonable trade-off, but it is not DRM.
- Apps Script cannot see which website called it, so it cannot restrict by origin. Spam protection is a hidden honeypot field, strict server-side validation, one row per email and a lock against concurrent submissions. If spam becomes a problem, add Cloudflare Turnstile later.

## 5. Frontend configuration

Copy `.env.example` to `.env.local` and fill in (all values are public; never put secrets in `VITE_` variables):

```
VITE_DEMO_API_URL=https://script.google.com/macros/s/XXXX/exec
VITE_PREVIEW_VIDEO_URL=            # public preview, see section 6
VITE_PREVIEW_POSTER_URL=           # optional thumbnail
```

On Vercel set the same names under **Project → Settings → Environment Variables**, then **redeploy** (Vite bakes them in at build time).

Other things to set by hand:
- `src/config.ts → LINKS.email` (and LinkedIn/GitHub). The Privacy Policy tells students to use the contact details in the footer for deletion requests, so add an email before launch.
- Chapter timestamps (optional): in `DEMO_CHAPTERS` add `start: 95` (seconds) to a chapter. A "Jump to 1:35" button then appears.

## 6. Adding your videos

**Public preview (2–3 min)**: set `VITE_PREVIEW_VIDEO_URL` to one of:
- a YouTube link (`https://youtu.be/...`): loaded from the privacy-enhanced `youtube-nocookie.com`, only after the visitor clicks play;
- a Vimeo link (`https://vimeo.com/123456789`);
- a direct `https://…/preview.mp4` or `.webm` file, or put `preview.mp4` in `public/` and use `/preview.mp4`.
Until it is set, visitors see "Preview video coming soon".

**Full demo**: set the Script property `DEMO_VIDEO_URL` (https only) to the same kinds of links. Do **not** put the full video in `public/` or in any `VITE_` variable, because that would make it public.

## 7. Local testing

```
npm install
npm run test:api       # 13 automated checks of the Apps Script logic (token, duplicates, validation...)
npm run demo:api       # local stand-in API on http://localhost:8787
```
In a second terminal: create `.env.local` with `VITE_DEMO_API_URL=http://localhost:8787`, then `npm run dev` and open http://localhost:5173.
`LOCAL_DEMO_VIDEO_URL=https://… npm run demo:api` sets the full-demo video. Visit http://localhost:8787/__rows to see what would be in the sheet.

The local API runs your real `Code.gs` against an in-memory sheet. It proves the logic, **not** your real Google deployment (permissions, deployment access, quotas). Test the deployed version with the checklist below.

## 8. GitHub and Vercel

```
git init && git add . && git commit -m "Add free demo registration and /demo page"
git branch -M main && git remote add origin https://github.com/<you>/<repo>.git && git push -u origin main
```
Vercel → Add New Project → import the repo. Framework Vite, build `npm run build`, output `dist` (auto-detected). Add the environment variables (section 5) before the first deploy, or redeploy after adding them. `vercel.json` handles `/demo` on refresh.

## 9. Final testing checklist (on the real deployment)

- [ ] Landing page looks unchanged apart from the new button, the Free Demo link and the new section.
- [ ] Preview plays without registering. "Register Now" buttons still open the Google Form.
- [ ] Submitting the empty form shows errors; bad email/phone are rejected; consent box is required and unchecked by default.
- [ ] Register with a real email: a row appears in the `Demo Registrations` tab with source `Website Demo`, consent + timestamps, `Granted`, watched `Unknown`.
- [ ] You land on `/demo` and the full video plays. Refresh keeps working.
- [ ] Register again with the same email (different capitalisation): no new row; access restored.
- [ ] Open `/demo` in a private window: you see the registration form, not the video.
- [ ] Turn off your internet, submit the form: error shown, demo stays locked. Reconnect and "Try Again" works.
- [ ] Set the row's access to `Revoked`: refreshing `/demo` locks it again.
- [ ] Check phone width (about 390 px): modal and `/demo` fit without sideways scrolling.
- [ ] Browser dev tools → Sources/Network: no secrets, and the full video URL appears only after registration.
- [ ] "Download syllabus (PDF)" downloads the right file. "Enquire About Joining for ₹999" opens your Google Form.
- [ ] Privacy Policy link in the form opens the updated policy.

## 10. Things you still need to do

1. Deploy the Apps Script and paste its URL into `VITE_DEMO_API_URL` (section 3).
2. Provide the preview video and the full demo video (section 6).
3. Add `LINKS.email` in `src/config.ts`.
4. Read `public/privacy.html` and make sure it matches how you really follow up (it says students may be contacted by email or WhatsApp). It does not state a business address, refund terms or retention period, because none were provided.
5. The instructor photo is still the existing placeholder in `Sections.tsx`; this change did not touch it.
