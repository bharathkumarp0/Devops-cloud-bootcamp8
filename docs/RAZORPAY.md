# Razorpay setup (about 15 minutes)

## How it works
1. The student clicks **Pay & Book Your Seat**. Your Apps Script creates a Razorpay order for the fixed fee (the browser can't change the amount).
2. Razorpay Checkout opens (UPI, cards, netbanking, wallets). The student pays on Razorpay's secure window.
3. The browser sends the result to your Apps Script. It checks the **signature** with your secret key, then **asks Razorpay directly** that the payment is captured, for the right order and amount. Only then the sheet says **Paid** and the student's profile shows it.
4. If the student closes the page after paying, they press **"I already paid: check payment status"**, or your script finds the payment later (see "Catch missed payments").

Your **Key Secret never reaches the website**. It lives only in Apps Script Script properties. (Razorpay's webhook is not used: Apps Script cannot read the signature header that webhooks need, so confirmation goes through Razorpay's API instead, which is equally safe.)

## Step 1. Get your keys (Test mode first)
1. Log in to the Razorpay Dashboard. Switch the toggle at the top to **Test Mode**.
2. **Account & Settings > API Keys > Generate Test Key.** Copy the **Key Id** (`rzp_test_...`) and the **Key Secret** (shown once: save it).
3. **Settings > Payment capture:** keep it on **Automatic** (the code also captures "authorized" payments if yours is manual).

## Step 2. Add them to Apps Script
1. Replace `appsscript.json` (Project Settings > show manifest) and `Code.gs` with the files in `apps-script/`, run **setup**.
2. Project Settings > **Script properties**, add:
   | Name | Value |
   |---|---|
   | `RAZORPAY_KEY_ID` | `rzp_test_...` |
   | `RAZORPAY_KEY_SECRET` | your secret |
   | `COURSE_FEE_INR` | *(optional)* default 999 |
3. Run **testSetup**. The line "Razorpay keys work" must say PASS (it makes one real test call to Razorpay).
4. **Deploy > Manage deployments > pencil > New version > Deploy**. Opening the web app URL should show `"version":"2026-11-25-razorpay-v1"`.
5. Rebuild and redeploy the website (the `render.yaml` / `vercel.json` already allow Razorpay in the security headers).

## Step 3. Test in Test Mode
Register on your site, click **Pay & Book Your Seat**, and pay with Razorpay's test details (Dashboard > Payments > test cards, or the test UPI ID `success@razorpay`). The window shows **TEST MODE**. After paying, the profile should say **Paid** and the sheet row should show Paid, amount 999, Verification method = Razorpay.

## Step 4. Go live
1. Complete **Account Activation (KYC)** in Razorpay (business/PAN/bank details). Until it is approved, Live keys will not work.
2. Switch the dashboard to **Live Mode**, generate **Live Keys** (`rzp_live_...`), and replace the two Script properties. Run **testSetup** again. (No website change needed; the site shows "TEST MODE" only for test keys.)
3. Make one real small payment yourself first (set `COURSE_FEE_INR` to `1` for that test, then change it back to 999) and refund it from the Dashboard.

## Catch missed payments (recommended)
Apps Script editor > **Triggers** (clock icon) > Add Trigger > function `reconcileAllPayments`, event source **Time-driven**, **every 10 minutes**. It confirms any payment that was made while the student's page was closed.

## Day to day
- Payments and settlements: Razorpay Dashboard. Each student's row has **Razorpay order ID**, **Razorpay payment ID**, amount and date.
- Refunds: do them in the Razorpay Dashboard, then set the student's **Payment status** to `Refunded` in the sheet.
- Cash or bank transfer: select the student's row, then menu **Bootcamp > Mark selected row as paid (manual)**.
- Every important event is in the **Audit Log** tab (registration IDs only, no personal data).

## Protections built in
- Amount and order are created on the server. A payment is accepted only if the signature is valid **and** Razorpay confirms it is captured, for this student's own order, for exactly the fee.
- A payment ID can unlock only one registration. 10 orders per hour per student.
- Keys: secret only in Script properties; Key Id is public by design.
- The browser is allowed to talk only to Razorpay's domains for checkout (Content-Security-Policy).

## Fees and limits
Razorpay charges its standard fee per transaction (see their pricing page) and settles to your bank on their schedule. If checkout is blocked by a browser extension or a very strict network, the student can use "check payment status" or contact you.
