# Security checklist

## Already built into the code
- **Browser protections** (`render.yaml` / `vercel.json`): Content-Security-Policy (only your own scripts and Razorpay Checkout run; only YouTube/Vimeo/Drive may be embedded; only your Apps Script and Razorpay may be contacted), HTTPS-only (HSTS), no framing (clickjacking), no MIME sniffing, no camera/microphone/location, same-origin opener policy.
- **Private pages** `/demo` and `/profile` are `noindex` and never cached.
- **No secrets in the website**: signing key, Razorpay secret and demo video link live only in Apps Script Script properties.
- **Server-side validation** of every field, formula-injection stripping, honeypot, per-student and global rate limits, one-time email codes (5 tries, 10 minutes), signed expiring tokens.
- **Payments (Razorpay)**: never trusted from the browser. The amount is fixed on the server, the signature is checked, and Razorpay is asked directly before anything is marked Paid. Replay protection and an audit log.
- **Dependencies**: `npm audit` reports 0 known vulnerabilities (run it again before each release).

## Things only you can do
1. Turn on **2-step verification** for the Google account that owns the Sheet/Script (best single protection: it holds all student data and your Razorpay secret).
2. Keep the Sheet **private**. Share it with nobody, or give named people "Viewer" only. Never "Anyone with the link".
3. Keep your GitHub repo free of secrets. Only `VITE_` values go in Render, and they are public by design (the Apps Script URL, the preview video link).
4. If you think the signing key leaked: Script properties > delete `TOKEN_SECRET` > run `setup` (everyone is signed out). If the **Razorpay secret** may have leaked: Razorpay Dashboard > API Keys > regenerate, then update `RAZORPAY_KEY_SECRET`.
5. Use a strong, unique password + 2FA on Render, GitHub and your domain registrar.
6. Do not post screenshots of the sheet, your UPI app or the Script properties.
7. Review the **Audit Log** tab now and then for odd activity (many `rate_limited` or `utr_reuse_blocked` lines).

## Known trade-offs
- The sign-in token is kept in the browser's local storage so students stay signed in. The strict CSP makes script injection very unlikely, but a shared computer should use **Sign out**.
- The Apps Script web address is public (it must be). It only answers the actions in `Code.gs`, all validated.
