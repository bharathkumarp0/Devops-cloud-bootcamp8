# Administrator dashboard setup

The dashboard is available at `/admin`. It uses a separate administrator OTP flow; it does not reuse student OTPs or student session tokens. The backend remains the authority for every admin request.

## 1. Configure Apps Script properties

In Apps Script, open **Project Settings → Script Properties** and add:

- `ADMIN_EMAIL` — the one exact email address allowed to administer this bootcamp. Use lowercase.
- `ADMIN_TOKEN_SECRET` — generated automatically by the updated `setup()` if missing. Do not share it.

Keep the existing `TOKEN_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `DEMO_VIDEO_URL`, and `COURSE_FEE_INR` properties. Never put secrets in `.env`, `VITE_` variables, React source, or Git.

## 2. Update Apps Script

1. Back up the current Apps Script project and spreadsheet.
2. Replace the contents of `Code.gs` with the updated `apps-script/Code.gs`.
3. Save. Run `setup()` once (it preserves existing student rows and creates the separate admin signing secret if absent).
4. Confirm `ADMIN_EMAIL` is set.
5. Run `testSetup()` and review the execution log.
6. Deploy → Manage deployments → Edit the existing Web App deployment → select **New version** → Deploy. Keep execution as the script owner and access as Anyone, because the public student endpoints need to reach it; every admin endpoint separately validates the signed admin session server-side.
7. Open the `/exec` URL and confirm it reports `2026-11-27-razorpay-admin-v1`.

## 3. Frontend

Build and deploy the updated React app. Keep `VITE_DEMO_API_URL` pointing to the same Apps Script `/exec` URL. Open `/admin`, request the OTP, and sign in using the exact `ADMIN_EMAIL`. Admin session is held in `sessionStorage` and expires after six hours. Sign out when finished.

## Security notes

- The admin email allowlist and admin signing secret are checked only in Apps Script. The browser cannot grant itself admin rights.
- Admin endpoints return only the student fields needed by the dashboard and require a valid, unexpired, cached signed admin session on every request.
- Payment status is read-only in the dashboard. Only the existing Razorpay verification/reconciliation flow or the existing trusted spreadsheet manual-payment workflow may mark a payment as paid. Enrollment and completion updates are blocked for unpaid students; certificate issuance requires completion.
- OTPs expire after five minutes, are one-time, and are limited to five wrong attempts. Login requests are rate-limited.
- This remains a small-business Apps Script deployment, not a substitute for a dedicated identity provider. Protect the Google account with strong unique credentials and 2-step verification, restrict spreadsheet sharing, review Apps Script executions, and do not expose the sheet publicly. Google Apps Script CacheService is temporary storage; if you need guaranteed durable sessions, multiple admins, or higher traffic, migrate the admin API to a dedicated backend and database.
