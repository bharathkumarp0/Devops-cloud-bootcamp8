# Profile, payment status, certificates and Google Form sync

## How it works
- **Database = your private Google Sheet** (tab "Demo Registrations"). Every registration is saved there first.
- The same registration is then **copied into your Google Form** (6 fields: Full Name, Email, WhatsApp, City, Graduation Year, College Name). If the form copy fails, the registration is still saved and the column **Google Form sync** says why. Run `retryFormSync` in Apps Script to resend.
- Students open **/profile** to see their details, payment and certificate. They sign in with a **6-digit code emailed to them** (no password). Without this, anyone who knew an email could read someone else's profile.
- Payment and certificate are shown from the sheet. **You** change them in the sheet (a Razorpay webhook can write the payment columns later).

## One-time setup (after pasting the new Code.gs)
1. Apps Script editor: paste `apps-script/Code.gs`, run **setup** (adds the new columns; existing data is kept).
2. Run **checkFormSync**. The log should say "Form fields detected". Your form must be public (no sign-in, not limited to one response per person).
   If it cannot detect them: open the form, three-dots menu, **Get pre-filled link**, type a dummy answer in every field, **Get link**; copy the `entry.NNN` numbers from the link and add a Script property `FORM_ENTRY_MAP` =
   `{"name":"entry.1","email":"entry.2","whatsapp":"entry.3","city":"entry.4","gradYear":"entry.5","college":"entry.6"}`
3. The first time a sign-in email is sent, Google asks you to approve the "send email" permission: run `setup` again or deploy a **new version** (Deploy > Manage deployments > Edit > New version) and approve.
4. Deploy a new version of the web app (same URL). Then redeploy the website.

## Day-to-day (edit these columns in the sheet)
| To do this | Set |
|---|---|
| Record a payment | Payment status = Paid, Amount paid (INR), Payment date (YYYY-MM-DD), Payment reference; Enrollment status = Enrolled |
| Issue a certificate | Course completion status = Completed, Certificate status = **Issued** (ID and date are filled automatically) |
| Block someone | Demo access status = Revoked |

## Limits to know
- Free Gmail can send about 100 emails/day (sign-in codes). Fine for a small batch.
- Phone numbers: Indian mobile numbers only (10 digits, optional +91).
- Certificates are generated in the student's browser from the sheet data. Keep the Certificate ID in the sheet as your record for verification.
- The sheet works as the database for a small batch. When you add Razorpay or grow, move to a real database.
- The Google Form copy could not be tested against your real form here (the test uses a stand-in). Run `checkFormSync` and submit one real registration to confirm.

## Local testing
    npm run test:api     # 18 automated checks of the backend logic
    npm run demo:api     # local fake backend on :8787 (sign-in codes print in this terminal)
    # act as the admin:  http://localhost:8787/__set?email=you@example.com&Payment%20status=Paid
