/**
 * DevOps & Cloud Bootcamp - registration, profile and certificate API
 * Google Apps Script web app, bound to the PRIVATE Google Sheet that is used as the database.
 *
 * All calls are POST with a JSON body sent as text/plain (no CORS preflight):
 *   register     { name, email, whatsapp, city, college, gradYear, consent, website }
 *                -> { ok, token, expiresAt, firstName, formSync }  (only after the row is saved)
 *                -> { ok:false, code:'already_registered' | 'invalid_input' | ... , error }
 *   requestLogin { email }              -> sends a 6-digit code to a REGISTERED email (same reply either way)
 *   login        { email, code }        -> { ok, token, expiresAt, firstName }
 *   verify       { token }              -> { ok, videoUrl, firstName, expiresAt }
 *   profile      { token }              -> { ok, profile:{ details, payment, certificate }, expiresAt }
 *   createPaymentOrder { token }        -> creates (or reuses) a Razorpay order for the fixed course fee
 *   verifyPayment{ token, orderId, paymentId, signature } -> verifies the signature AND asks Razorpay directly, then marks Paid
 *   checkPayment { token }              -> recovers a payment if the student closed the page after paying
 *
 * Script Properties (private, never sent to the browser):
 *   TOKEN_SECRET     created by setup()
 *   DEMO_VIDEO_URL   https URL of the full demo video
 *   TOKEN_TTL_HOURS  optional, default 12
 *   GOOGLE_FORM_ID   optional, defaults to the bootcamp registration form
 *   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET   from the Razorpay dashboard (use rzp_test_ keys first)
 *   COURSE_FEE_INR           optional, default 999
 *   FORM_ENTRY_MAP   optional JSON {"name":"entry.1","email":"entry.2",...} if auto-detection fails
 */

var BACKEND_VERSION = '2026-11-27-razorpay-admin-v2'; // open the web app URL in a browser: it must show this version
var SHEET_NAME = 'Demo Registrations';
var SOURCE = 'Website Demo';
var DEFAULT_TTL_HOURS = 12;
var COURSE_FEE_INR = 999;
var DEFAULT_FORM_ID = '1FAIpQLSch0xqhFt7fgdiOG0_03ssFAf_E7JOrOY3bDLMjckuVTN9LIg';

// New columns are only ever appended, so an existing sheet keeps working.
var HEADERS = [
  'Registration ID', 'Registration timestamp', 'Student name', 'Email', 'WhatsApp',
  'College', 'Graduation year', 'Registration source', 'Consent status', 'Consent timestamp',
  'Demo access status', 'Demo watched status', 'Interest status', 'Follow-up status',
  'Payment status', 'Enrollment status', 'Remarks',
  'City', 'Google Form sync', 'Amount paid (INR)', 'Payment date', 'Payment reference',
  'Course completion status', 'Certificate status', 'Certificate ID', 'Certificate issued on',
  'Razorpay order ID', 'Razorpay payment ID', 'Verification method'
];

var DROPDOWNS = {
  'Demo access status': ['Granted', 'Revoked'],
  'Demo watched status': ['Unknown', 'Yes', 'No'],
  'Interest status': ['Unknown', 'Interested', 'Not interested'],
  'Follow-up status': ['Pending', 'Contacted', 'Callback scheduled', 'Closed'],
  'Payment status': ['Not paid', 'Paid', 'Failed', 'Refunded', 'Partial'],
  'Enrollment status': ['Not enrolled', 'Enrolled', 'Waitlisted'],
  'Course completion status': ['Not started', 'In progress', 'Completed'],
  'Certificate status': ['Not issued', 'Issued']
};

function col_(header) { return HEADERS.indexOf(header) + 1; }

function feeInr_() {
  var f = parseFloat(PropertiesService.getScriptProperties().getProperty('COURSE_FEE_INR'));
  return f > 0 ? f : COURSE_FEE_INR;
}

/** Fixed-window counter in the script cache. Returns false when the limit is already used up. */
function allow_(key, max, seconds) {
  var cache = CacheService.getScriptCache();
  var k = 'rl:' + key + ':' + Math.floor(Date.now() / (seconds * 1000));
  var n = parseInt(cache.get(k) || '0', 10);
  if (n >= max) return false;
  cache.put(k, String(n + 1), seconds + 5);
  return true;
}

/** Append-only log of important events. Holds registration IDs only, never names, emails or bank details. */
var AUDIT_SHEET = 'Audit Log';
function audit_(regId, event, detail) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(AUDIT_SHEET);
    if (!sh) { sh = ss.insertSheet(AUDIT_SHEET); sh.getRange(1, 1, 1, 4).setValues([['Time', 'Registration ID', 'Event', 'Detail']]).setFontWeight('bold'); }
    sh.getRange(sh.getLastRow() + 1, 1, 1, 4).setValues([[nowStamp_(), regId || '', event, String(detail || '').substring(0, 200)]]);
  } catch (err) { console.error('audit failed: ' + err); }
}


/* ------------------------------------------------------------------ */
/* One-time setup: run `setup` once from the Apps Script editor.        */
/* ------------------------------------------------------------------ */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setBackground('#102A56').setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);

  var dataRows = Math.max(sheet.getMaxRows() - 1, 1);
  sheet.getRange(2, 1, dataRows, HEADERS.length).setNumberFormat('@'); // plain text: keeps phone numbers intact

  Object.keys(DROPDOWNS).forEach(function (header) {
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(DROPDOWNS[header], true).setAllowInvalid(true).build();
    sheet.getRange(2, col_(header), dataRows, 1).setDataValidation(rule);
  });

  if (!ss.getSheetByName(AUDIT_SHEET)) audit_('', 'setup', 'audit log created');

  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('TOKEN_SECRET')) {
    props.setProperty('TOKEN_SECRET', Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid());
  }
  if (!props.getProperty('ADMIN_TOKEN_SECRET')) {
    props.setProperty('ADMIN_TOKEN_SECRET', Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid());
  }
  Logger.log('Setup complete. Add DEMO_VIDEO_URL in Script properties, run checkFormSync(), then deploy as a web app.');
}

/**
 * Run from the editor (also grants the permissions the web app needs). Read the result in View > Logs.
 * Every line must say PASS. A FAIL line says what to fix.
 */
function testSetup() {
  var out = [];
  function check(name, fn) {
    try { var r = fn(); out.push('PASS  ' + name + (r ? '  (' + r + ')' : '')); }
    catch (e) { out.push('FAIL  ' + name + '  ->  ' + (e && e.message ? e.message : e)); }
  }
  check('Web app code version', function () { return BACKEND_VERSION; });
  check('Sheet "' + SHEET_NAME + '" exists with every column', function () {
    var head = getSheet_().getRange(1, 1, 1, HEADERS.length).getValues()[0];
    var bad = HEADERS.filter(function (h, i) { return head[i] !== h; });
    if (bad.length) throw new Error('missing or misplaced: ' + bad.join(', ') + '. Run setup()');
  });
  check('TOKEN_SECRET exists', function () { getSecret_(); });
  check('DEMO_VIDEO_URL is an https link', function () {
    var u = String(PropertiesService.getScriptProperties().getProperty('DEMO_VIDEO_URL') || '');
    if (!/^https:\/\//i.test(u)) throw new Error('add DEMO_VIDEO_URL in Project Settings > Script properties');
  });
  check('Google Form questions detected', function () {
    var m = getFormEntries_(true);
    if (!m) throw new Error('could not read the form. Make sure it is public, or add FORM_ENTRY_MAP (see docs/PROFILE_SETUP.md)');
    return Object.keys(m).join(', ');
  });
  check('Razorpay keys work', function () {
    var k = rzpKeys_();
    if (!k) throw new Error('add RAZORPAY_KEY_ID (rzp_test_... or rzp_live_...) and RAZORPAY_KEY_SECRET in Script properties');
    rzp_('get', '/orders?count=1'); // a real call: fails with 401 if the keys are wrong
    return k.mode.toUpperCase() + ' mode, fee Rs ' + feeInr_();
  });
  check('Permission to send email (needed for sign-in codes)', function () { return MailApp.getRemainingDailyQuota() + ' emails left today'; });
  Logger.log(out.join('\n'));
  return out;
}

/** Run once from the editor: shows whether the Google Form fields were detected (needs the form to be public). */
function checkFormSync() {
  var map = getFormEntries_(true);
  Logger.log(map ? 'Form fields detected: ' + JSON.stringify(map)
                 : 'Could not detect the form fields. Add FORM_ENTRY_MAP in Script properties (see docs/PROFILE_SETUP.md).');
}

/** Run from the editor to push rows whose Google Form sync is not "Synced" (for example after a temporary failure). */
function retryFormSync() {
  var sheet = getSheet_();
  var last = sheet.getLastRow();
  for (var r = 2; r <= last; r++) {
    var o = readRow_(sheet, r);
    if (!o['Registration ID'] || String(o['Google Form sync']).indexOf('Synced') === 0) continue;
    var status = syncToForm_({ name: o['Student name'], email: o['Email'], whatsapp: o['WhatsApp'], city: o['City'], college: o['College'], gradYear: o['Graduation year'] });
    sheet.getRange(r, col_('Google Form sync')).setValue(status);
  }
}

/* ------------------------------------------------------------------ */
/* Web app entry points                                                 */
/* ------------------------------------------------------------------ */
function doGet() { return json_({ ok: true, service: 'bootcamp-api', version: BACKEND_VERSION }); }

function doPost(e) {
  try {
    var body = parseBody_(e);
    if (!body) return json_({ ok: false, code: 'bad_request', error: 'Invalid request.' });
    switch (body.action) {
      case 'register': return json_(register_(body));
      case 'requestLogin': return json_(requestLogin_(body));
      case 'login': return json_(login_(body));
      case 'verify': return json_(verify_(body));
      case 'profile': return json_(profile_(body));
      case 'createPaymentOrder': return json_(createPaymentOrder_(body));
      case 'verifyPayment': return json_(verifyPayment_(body));
      case 'checkPayment': return json_(checkPayment_(body));
      case 'adminRequestOtp': return json_(adminRequestOtp_(body));
      case 'adminVerifyOtp': return json_(adminVerifyOtp_(body));
      case 'adminDashboard': return json_(adminDashboard_(body));
      case 'adminStudents': return json_(adminStudents_(body));
      case 'adminUpdateStudent': return json_(adminUpdateStudent_(body));
      default: return json_({ ok: false, code: 'bad_request', error: 'Unknown action.' });
    }
  } catch (err) {
    console.error(err && err.stack ? err.stack : String(err));
    return json_({ ok: false, code: 'server_error', error: 'Something went wrong on our side. Please try again.' });
  }
}

function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function parseBody_(e) {
  var raw = e && e.postData && e.postData.contents;
  if (!raw || raw.length > 5000) return null;
  try { var p = JSON.parse(raw); return p && typeof p === 'object' ? p : null; } catch (err) { return null; }
}

/* ------------------------------------------------------------------ */
/* Single-administrator console. Configure ADMIN_EMAIL in Script Properties. */
var ADMIN_OTP_TTL_SECONDS = 300;
var ADMIN_SESSION_TTL_SECONDS = 21600;
function adminEmail_() { return normalizeEmail_(PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL')); }
function adminSecret_() {
  var s = PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN_SECRET');
  if (!s) throw new Error('ADMIN_TOKEN_SECRET missing. Run setup().');
  return s;
}
function adminSign_(value) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(value, adminSecret_())).replace(/=+$/, ''); }
function adminOtpKey_(email) { return 'adminotp:' + adminSign_(email).substring(0, 32); }
function adminRequestOtp_(b) {
  var email = normalizeEmail_(b.email), allowed = adminEmail_();
  if (!email || !allowed || email !== allowed) return { ok: false, code: 'not_allowed', error: 'Administrator access is not available for this account.' };
  var cache = CacheService.getScriptCache(), key = adminOtpKey_(email), wait = key + ':wait';
  if (cache.get(wait)) return { ok: false, code: 'wait', error: 'Please wait 60 seconds before requesting another code.' };
  if (!allow_('admin-otp', 5, 3600)) return { ok: false, code: 'rate_limited', error: 'Too many login attempts. Try again later.' };
  cache.put(wait, '1', 60);
  var n = ('000000' + (parseInt(Utilities.getUuid().replace(/-/g, '').substring(0, 8), 16) % 1000000)).slice(-6);
  cache.put(key, JSON.stringify({ hash: adminSign_('otp|' + email + '|' + n), attempts: 0 }), ADMIN_OTP_TTL_SECONDS);
  try {
    MailApp.sendEmail({ to: email, subject: 'Your Bootcamp Admin login code', body: 'Your administrator sign-in code is ' + n + '. It expires in 5 minutes and can be used once. If you did not request it, ignore this email.' });
  } catch (err) { cache.remove(key); cache.remove(wait); return { ok: false, code: 'email_failed', error: 'Could not send the administrator code. Please try later.' }; }
  audit_('', 'admin_otp_requested', 'administrator OTP requested');
  return { ok: true, message: 'A sign-in code has been sent to the configured administrator email.' };
}
function adminVerifyOtp_(b) {
  var email = normalizeEmail_(b.email), code = String(b.code || '').trim(), allowed = adminEmail_();
  var key = email ? adminOtpKey_(email) : '';
  if (!email || email !== allowed || !/^\d{6}$/.test(code)) return { ok: false, code: 'invalid_code', error: 'The code is invalid or expired.' };
  var cache = CacheService.getScriptCache(), raw = cache.get(key);
  if (!raw) return { ok: false, code: 'invalid_code', error: 'The code is invalid or expired.' };
  var rec = JSON.parse(raw);
  if (rec.attempts >= 5) { cache.remove(key); return { ok: false, code: 'invalid_code', error: 'Too many incorrect attempts. Request a new code.' }; }
  if (!safeEqual_(rec.hash, adminSign_('otp|' + email + '|' + code))) {
    rec.attempts++; cache.put(key, JSON.stringify(rec), ADMIN_OTP_TTL_SECONDS);
    return { ok: false, code: 'invalid_code', error: 'The code is invalid or expired.' };
  }
  cache.remove(key);
  var expires = Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000, nonce = Utilities.getUuid();
  // Use a delimiter that cannot occur in a valid email address.
  // Do not store the session in CacheService: cache entries may be evicted early.
  var data = email + '|' + expires + '|' + nonce;
  var token = data + '|' + adminSign_('session|' + data);
  audit_('', 'admin_login', 'administrator email OTP');
  return { ok: true, token: token, expiresAt: expires };
}
function requireAdmin_(token) {
  if (typeof token !== 'string' || token.length > 500) return null;
  var p = token.split('|');
  if (p.length !== 4 || p[0] !== adminEmail_() || !/^\d{10,15}$/.test(p[1]) || Number(p[1]) < Date.now()) return null;
  var data = p[0] + '|' + p[1] + '|' + p[2];
  if (!safeEqual_(adminSign_('session|' + data), p[3])) return null;
  return p[0];
}
function adminDashboard_(b) {
  if (!requireAdmin_(b.adminToken)) return { ok: false, code: 'unauthorized', error: 'Your administrator session expired. Sign in again.' };
  var sh = getSheet_(), last = sh.getLastRow(), paid = 0, pending = 0, revenue = 0, enrolled = 0, total = 0;
  for (var r = 2; r <= last; r++) {
    var o = readRow_(sh, r); if (!o['Registration ID']) continue;
    total++;
    if (isPaid_(o)) { paid++; revenue += Number(o['Amount paid (INR)']) || feeInr_(); } else pending++;
    if (String(o['Enrollment status']).toLowerCase() === 'enrolled') enrolled++;
  }
  return { ok: true, stats: { total: total, paid: paid, pending: pending, enrolled: enrolled, revenue: revenue, feeInr: feeInr_() } };
}
function adminStudents_(b) {
  if (!requireAdmin_(b.adminToken)) return { ok: false, code: 'unauthorized', error: 'Your administrator session expired. Sign in again.' };
  var sh = getSheet_(), last = sh.getLastRow(), q = cleanText_(b.q || '', 100).toLowerCase();
  var page = Math.max(1, Math.min(10000, parseInt(b.page, 10) || 1)), size = Math.max(1, Math.min(50, parseInt(b.pageSize, 10) || 20));
  var status = cleanText_(b.status || '', 20).toLowerCase(), all = [];
  for (var r = last; r >= 2; r--) {
    var o = readRow_(sh, r); if (!o['Registration ID']) continue;
    var paid = isPaid_(o), hay = [o['Student name'], o['Email'], o['WhatsApp'], o['Registration ID'], o['College']].join(' ').toLowerCase();
    if (q && hay.indexOf(q) < 0) continue;
    if (status === 'paid' && !paid || status === 'pending' && paid) continue;
    all.push({ registrationId: o['Registration ID'], name: o['Student name'], email: o['Email'], phone: o['WhatsApp'], city: o['City'], college: o['College'], gradYear: o['Graduation year'], registeredOn: o['Registration timestamp'], paymentStatus: o['Payment status'] || 'Not paid', amountPaid: Number(o['Amount paid (INR)']) || 0, enrollmentStatus: o['Enrollment status'] || 'Not enrolled', demoAccess: o['Demo access status'] || 'Granted', followUp: o['Follow-up status'] || 'Pending', completion: o['Course completion status'] || 'Not started', certificateStatus: o['Certificate status'] || 'Not issued', remarks: o['Remarks'] || '' });
  }
  var start = (page - 1) * size;
  return { ok: true, students: all.slice(start, start + size), total: all.length, page: page, pageSize: size };
}
function adminUpdateStudent_(b) {
  var email = requireAdmin_(b.adminToken);
  if (!email) return { ok: false, code: 'unauthorized', error: 'Your administrator session expired. Sign in again.' };
  var id = cleanText_(b.registrationId, 20), changes = b.changes || {}, allowed = {
    'Demo access status': ['Granted', 'Revoked'], 'Enrollment status': ['Not enrolled', 'Enrolled', 'Waitlisted'],
    'Follow-up status': ['Pending', 'Contacted', 'Callback scheduled', 'Closed'],
    'Course completion status': ['Not started', 'In progress', 'Completed'], 'Certificate status': ['Not issued', 'Issued']
  };
  var sh = getSheet_(), row = findRowByValue_(sh, col_('Registration ID'), id, false);
  if (row < 2) return { ok: false, code: 'not_found', error: 'Student record was not found.' };
  var current = readRow_(sh, row);
  if (changes['Enrollment status'] === 'Enrolled' && !isPaid_(current)) return { ok: false, code: 'payment_required', error: 'A student can be enrolled only after payment is verified.' };
  if (changes['Course completion status'] === 'Completed' && !isPaid_(current)) return { ok: false, code: 'payment_required', error: 'Course completion can be recorded only for a paid student.' };
  if (changes['Certificate status'] === 'Issued' && (String(current['Course completion status']).toLowerCase() !== 'completed' && changes['Course completion status'] !== 'Completed')) return { ok: false, code: 'completion_required', error: 'Mark the course as completed before issuing a certificate.' };
  var touched = [];
  Object.keys(changes).forEach(function (header) {
    if (header === 'Remarks') { sh.getRange(row, col_(header)).setValue(cleanText_(changes[header], 500)); touched.push(header); }
    else if (allowed[header] && allowed[header].indexOf(String(changes[header])) >= 0) { sh.getRange(row, col_(header)).setValue(changes[header]); touched.push(header); }
  });
  if (!touched.length) return { ok: false, code: 'invalid_update', error: 'No valid fields were provided.' };
  audit_(id, 'admin_update', touched.join(', '));
  return { ok: true, updated: touched };
}

/* ------------------------------------------------------------------ */
/* Validation (the browser applies the same rules in src/lib/demoApi.ts) */
/* ------------------------------------------------------------------ */
var NAME_RE = /^\p{L}[\p{L}.'\u2019-]*(?:\s+\p{L}[\p{L}.'\u2019-]*)+$/u;
var CITY_RE = /^\p{L}[\p{L}\s.'\u2019,()-]{1,59}$/u;
var EMAIL_RE = /^[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

function cleanText_(value, max) {
  var s = String(value == null ? '' : value).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/^[=+\-@]+/, '').trim(); // defuse spreadsheet formula injection
  return s.substring(0, max);
}
function letterCount_(s) { var m = s.match(/\p{L}/gu); return m ? m.length : 0; }

function normalizeEmail_(raw) {
  var email = String(raw == null ? '' : raw).trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email) || email.indexOf('..') > -1) return null;
  var local = email.split('@')[0];
  if (local.length > 64 || local.charAt(0) === '.' || local.charAt(local.length - 1) === '.') return null;
  return email;
}

/** Indian mobile numbers only: 10 digits starting 6-9, optional +91 / 91 / 0 prefix. Returns the 10 digits or null. */
function normalizeMobile_(raw) {
  var d = String(raw == null ? '' : raw).replace(/[\s\-().]/g, '');
  if (!/^\+?\d+$/.test(d)) return null;
  d = d.replace(/^\+/, '');
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
  if (!/^[6-9]\d{9}$/.test(d) || /^(\d)\1{9}$/.test(d)) return null;
  return d;
}

function validate_(b) {
  var name = cleanText_(b.name, 100);
  if (!NAME_RE.test(name) || letterCount_(name) < 3) return { error: 'Please enter your full name (first name and last name).' };
  var email = normalizeEmail_(b.email);
  if (!email) return { error: 'Please enter a valid email address.' };
  var phone = normalizeMobile_(b.whatsapp);
  if (!phone) return { error: 'Please enter a valid 10-digit Indian mobile number for WhatsApp.' };
  var city = cleanText_(b.city, 60);
  if (!CITY_RE.test(city) || letterCount_(city) < 2) return { error: 'Please enter your current city.' };
  var college = cleanText_(b.college, 120);
  if (college.length < 3 || letterCount_(college) < 3) return { error: 'Please enter your college name.' };
  var year = String(b.gradYear == null ? '' : b.gradYear).trim();
  if (!/^\d{4}$/.test(year) || +year < 2015 || +year > 2040) return { error: 'Please choose your graduation (pass-out) year.' };
  if (b.consent !== true) return { error: 'Consent is required to register.', code: 'consent_required' };
  return { value: { name: name, email: email, whatsapp: phone, city: city, college: college, gradYear: year } };
}

/* ------------------------------------------------------------------ */
/* Sheet helpers                                                        */
/* ------------------------------------------------------------------ */
function nowStamp_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss'); }

function getSheet_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Sheet "' + SHEET_NAME + '" not found. Run setup() first.');
  return sheet;
}

function findRowByValue_(sheet, column, wanted, lowercase) {
  var last = sheet.getLastRow();
  if (last < 2) return -1;
  var values = sheet.getRange(2, column, last - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) {
    var v = String(values[i][0]).trim();
    if (lowercase) v = v.toLowerCase();
    if (v === wanted) return i + 2;
  }
  return -1;
}

function readRow_(sheet, row) {
  var values = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0] || [];
  var o = {};
  HEADERS.forEach(function (h, i) { o[h] = values[i] == null ? '' : String(values[i]).trim(); });
  return o;
}

/* ------------------------------------------------------------------ */
/* Registration                                                         */
/* ------------------------------------------------------------------ */
function register_(b) {
  if (b.website) return { ok: false, code: 'rejected', error: 'We could not process this submission.' }; // honeypot

  var checked = validate_(b);
  if (checked.error) return { ok: false, code: checked.code || 'invalid_input', error: checked.error };
  var v = checked.value;
  if (!allow_('register', 60, 3600)) { audit_('', 'rate_limited', 'register'); return { ok: false, code: 'busy', error: 'We are receiving many registrations right now. Please try again in a few minutes.' }; }

  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (err) { return { ok: false, code: 'busy', error: 'We are busy right now. Please try again in a moment.' }; }

  var id, row, sheet;
  try {
    sheet = getSheet_();
    if (findRowByValue_(sheet, col_('Email'), v.email, true) > 0) {
      // Never add a second row and never hand out a token for an existing email (that would expose someone's profile).
      return { ok: false, code: 'already_registered', error: 'This email is already registered. Use "Sign in with email code" to open your profile.' };
    }
    var stamp = nowStamp_();
    id = 'REG-' + Utilities.getUuid().replace(/-/g, '').substring(0, 8).toUpperCase();
    var rowValues = HEADERS.map(function (h) {
      switch (h) {
        case 'Registration ID': return id;
        case 'Registration timestamp': return stamp;
        case 'Student name': return v.name;
        case 'Email': return v.email;
        case 'WhatsApp': return v.whatsapp;
        case 'College': return v.college;
        case 'Graduation year': return v.gradYear;
        case 'City': return v.city;
        case 'Registration source': return SOURCE;
        case 'Consent status': return 'Consented';
        case 'Consent timestamp': return stamp;
        case 'Demo access status': return 'Granted';
        case 'Demo watched status': return 'Unknown';
        case 'Interest status': return 'Unknown';
        case 'Follow-up status': return 'Pending';
        case 'Payment status': return 'Not paid';
        case 'Enrollment status': return 'Not enrolled';
        case 'Google Form sync': return 'Pending';
        case 'Course completion status': return 'Not started';
        case 'Certificate status': return 'Not issued';
        default: return '';
      }
    });
    row = sheet.getLastRow() + 1;
    var range = sheet.getRange(row, 1, 1, HEADERS.length);
    range.setNumberFormat('@');
    range.setValues([rowValues]);
    SpreadsheetApp.flush();
    if (String(sheet.getRange(row, 1).getValue()) !== id) { // read back: report success only if it is really in the sheet
      return { ok: false, code: 'save_failed', error: 'We could not save your registration. Please try again.' };
    }
  } finally {
    lock.releaseLock();
  }

  // The sheet is the source of truth. The Google Form copy is best-effort and never blocks the student.
  var formSync = syncToForm_(v);
  try { sheet.getRange(row, col_('Google Form sync')).setValue(formSync); } catch (err) { /* ignore */ }

  audit_(id, 'registered', 'form sync: ' + formSync);
  var t = issueToken_(id);
  return { ok: true, token: t.token, expiresAt: t.expiresAt, firstName: v.name.split(' ')[0], formSync: formSync };
}

/* ------------------------------------------------------------------ */
/* Copy of each registration into the existing Google Form              */
/* ------------------------------------------------------------------ */
var FORM_KEYWORDS = { name: 'full name', email: 'email', whatsapp: 'whatsapp', city: 'city', gradYear: 'graduation', college: 'college' };

/** Reads question titles and entry IDs from the form page. Returns {name:'entry.123', ...} or null. */
function parseFormEntries_(html) {
  var m = String(html).match(/FB_PUBLIC_LOAD_DATA_\s*=\s*([\s\S]*?);\s*<\/script>/);
  if (!m) return null;
  var items;
  try { items = JSON.parse(m[1])[1][1]; } catch (err) { return null; }
  if (!items || !items.length) return null;
  var map = {};
  items.forEach(function (it) {
    var title = String((it && it[1]) || '').toLowerCase();
    var entry = it && it[4] && it[4][0] && it[4][0][0];
    if (!entry) return;
    Object.keys(FORM_KEYWORDS).forEach(function (k) {
      if (!map[k] && title.indexOf(FORM_KEYWORDS[k]) > -1) map[k] = 'entry.' + entry;
    });
  });
  return Object.keys(FORM_KEYWORDS).every(function (k) { return map[k]; }) ? map : null;
}

function getFormEntries_(forceRefresh) {
  var props = PropertiesService.getScriptProperties();
  var manual = props.getProperty('FORM_ENTRY_MAP');
  if (manual) { try { return JSON.parse(manual); } catch (err) { /* fall through to detection */ } }
  var cached = !forceRefresh && props.getProperty('FORM_ENTRY_CACHE');
  if (cached) { try { return JSON.parse(cached); } catch (err) { /* refetch */ } }
  var id = props.getProperty('GOOGLE_FORM_ID') || DEFAULT_FORM_ID;
  var res = UrlFetchApp.fetch('https://docs.google.com/forms/d/e/' + id + '/viewform', { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return null;
  var map = parseFormEntries_(res.getContentText());
  if (map) props.setProperty('FORM_ENTRY_CACHE', JSON.stringify(map));
  return map;
}

/** Returns a short status string that is stored in the "Google Form sync" column. */
function syncToForm_(v) {
  try {
    var map = getFormEntries_(false);
    if (!map) return 'Failed: form fields not detected';
    var payload = {};
    payload[map.name] = v.name; payload[map.email] = v.email; payload[map.whatsapp] = v.whatsapp;
    payload[map.city] = v.city; payload[map.gradYear] = v.gradYear; payload[map.college] = v.college;
    var id = PropertiesService.getScriptProperties().getProperty('GOOGLE_FORM_ID') || DEFAULT_FORM_ID;
    var res = UrlFetchApp.fetch('https://docs.google.com/forms/d/e/' + id + '/formResponse',
      { method: 'post', payload: payload, muteHttpExceptions: true, followRedirects: false });
    var code = res.getResponseCode();
    var loginRe = /accounts\.google\.com|ServiceLogin/i;
    if (code === 302) {
      var headers = res.getHeaders ? res.getHeaders() : {};
      var where = String(headers.Location || headers.location || '');
      return loginRe.test(where) ? 'Failed: the form asks people to sign in (turn off "Limit to 1 response" and any sign-in requirement)' : 'Synced';
    }
    if (code === 200) {
      var page = res.getContentText();
      if (loginRe.test(page)) return 'Failed: the form asks people to sign in (turn off "Limit to 1 response" and any sign-in requirement)';
      return /ConfirmationMessage|response has been recorded/i.test(page) ? 'Synced' : 'Unconfirmed: check the form responses';
    }
    return 'Failed: HTTP ' + code;
  } catch (err) {
    return 'Failed: ' + String(err && err.message ? err.message : err).substring(0, 80);
  }
}

/* ------------------------------------------------------------------ */
/* Signed, short-lived access tokens:  <registrationId>.<expiryMs>.<signature> */
/* ------------------------------------------------------------------ */
function getSecret_() {
  var secret = PropertiesService.getScriptProperties().getProperty('TOKEN_SECRET');
  if (!secret) throw new Error('TOKEN_SECRET missing. Run setup() first.');
  return secret;
}
function ttlMs_() {
  var hours = parseFloat(PropertiesService.getScriptProperties().getProperty('TOKEN_TTL_HOURS'));
  if (!(hours > 0)) hours = DEFAULT_TTL_HOURS;
  return hours * 3600 * 1000;
}
function sign_(data) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(data, getSecret_())).replace(/=+$/, ''); }
function issueToken_(registrationId) {
  var expiresAt = Date.now() + ttlMs_();
  var data = registrationId + '.' + expiresAt;
  return { token: data + '.' + sign_(data), expiresAt: expiresAt };
}
function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function checkToken_(token) {
  if (typeof token !== 'string' || token.length > 200) return { ok: false, code: 'invalid' };
  var parts = token.split('.');
  if (parts.length !== 3 || !/^REG-[A-Z0-9]{8}$/.test(parts[0]) || !/^\d{10,15}$/.test(parts[1])) return { ok: false, code: 'invalid' };
  if (!safeEqual_(sign_(parts[0] + '.' + parts[1]), parts[2])) return { ok: false, code: 'invalid' };
  if (Number(parts[1]) < Date.now()) return { ok: false, code: 'expired' };
  return { ok: true, registrationId: parts[0], expiresAt: Number(parts[1]) };
}

/* ------------------------------------------------------------------ */
/* Sign in with an emailed 6-digit code (no passwords)                  */
/* ------------------------------------------------------------------ */
var OTP_TTL_SECONDS = 600;
var OTP_MAX_ATTEMPTS = 5;

function otpKey_(email) { return 'otp:' + sign_('e:' + email).substring(0, 30); }

function requestLogin_(b) {
  var email = normalizeEmail_(b.email);
  if (!email) return { ok: false, code: 'invalid_input', error: 'Please enter a valid email address.' };
  var cache = CacheService.getScriptCache();
  var waitKey = 'wait:' + otpKey_(email);
  if (cache.get(waitKey)) return { ok: false, code: 'wait', error: 'A code was just sent. Please wait a minute before asking for another.' };
  cache.put(waitKey, '1', 60);
  if (!allow_('signin-mail', 100, 3600)) return { ok: false, code: 'busy', error: 'Too many sign-in requests right now. Please try again later.' };

  var sheet = getSheet_();
  var row = findRowByValue_(sheet, col_('Email'), email, true);
  if (row > 0 && String(sheet.getRange(row, col_('Demo access status')).getValue()).trim().toLowerCase() === 'granted') {
    var digits = String(parseInt(Utilities.getUuid().replace(/-/g, '').substring(0, 8), 16) % 1000000);
    var code = ('000000' + digits).slice(-6);
    cache.put(otpKey_(email), JSON.stringify({ h: sign_('otp.' + email + '.' + code), n: 0 }), OTP_TTL_SECONDS);
    try {
    MailApp.sendEmail({
      to: email,
      subject: 'Your sign-in code for the Hackathon to DevOps & Cloud Bootcamp',
      body: 'Your sign-in code is ' + code + '.\n\nIt works for 10 minutes. If you did not ask for it, you can ignore this email.\n\nHackathon to DevOps & Cloud Engineering Bootcamp'
    });
    } catch (err) {
      console.error('Could not send sign-in email: ' + (err && err.message ? err.message : err)); // see Apps Script > Executions
      cache.remove(otpKey_(email)); cache.remove(waitKey);
      return { ok: false, code: 'email_failed', error: 'We could not send the sign-in email right now. Please try again later or contact the instructor.' };
    }
  }
  // Same answer whether or not the email is registered, so nobody can use this to find out who registered.
  return { ok: true, message: 'If this email is registered, we have sent a 6-digit code. It works for 10 minutes.' };
}

function login_(b) {
  var email = normalizeEmail_(b.email);
  var code = String(b.code == null ? '' : b.code).trim();
  var bad = { ok: false, code: 'invalid_code', error: 'That code is not correct or has expired. Please request a new one.' };
  if (!email || !/^\d{6}$/.test(code)) return bad;
  var cache = CacheService.getScriptCache();
  var raw = cache.get(otpKey_(email));
  if (!raw) return bad;
  var rec = JSON.parse(raw);
  if (rec.n >= OTP_MAX_ATTEMPTS) { cache.remove(otpKey_(email)); return bad; }
  if (!safeEqual_(rec.h, sign_('otp.' + email + '.' + code))) {
    rec.n += 1;
    cache.put(otpKey_(email), JSON.stringify(rec), OTP_TTL_SECONDS);
    return bad;
  }
  cache.remove(otpKey_(email)); // a code works only once
  var sheet = getSheet_();
  var row = findRowByValue_(sheet, col_('Email'), email, true);
  if (row < 0) return bad;
  var o = readRow_(sheet, row);
  if (o['Demo access status'].toLowerCase() !== 'granted') return { ok: false, code: 'revoked', error: 'Access is not available for this email. Please contact the instructor.' };
  audit_(o['Registration ID'], 'signin', 'email code');
  var t = issueToken_(o['Registration ID']);
  return { ok: true, token: t.token, expiresAt: t.expiresAt, firstName: o['Student name'].split(' ')[0] };
}

/* ------------------------------------------------------------------ */
/* Demo video + profile                                                 */
/* ------------------------------------------------------------------ */
function verify_(b) {
  var checked = checkToken_(b.token);
  if (!checked.ok) return { ok: false, code: checked.code };
  var sheet = getSheet_();
  var row = findRowByValue_(sheet, 1, checked.registrationId, false);
  if (row < 0) return { ok: false, code: 'invalid' };
  var o = readRow_(sheet, row);
  if (o['Demo access status'].toLowerCase() !== 'granted') return { ok: false, code: 'revoked' };
  var url = String(PropertiesService.getScriptProperties().getProperty('DEMO_VIDEO_URL') || '').trim();
  if (!/^https:\/\//i.test(url)) url = '';
  return { ok: true, videoUrl: url, firstName: o['Student name'].split(' ')[0], expiresAt: checked.expiresAt };
}

function profile_(b) {
  var checked = checkToken_(b.token);
  if (!checked.ok) return { ok: false, code: checked.code };
  var sheet = getSheet_();
  var row = findRowByValue_(sheet, 1, checked.registrationId, false);
  if (row < 0) return { ok: false, code: 'invalid' };
  var o = readRow_(sheet, row);
  if (o['Demo access status'].toLowerCase() !== 'granted') return { ok: false, code: 'revoked' };

  var issued = o['Certificate status'].toLowerCase() === 'issued';
  if (issued && (!o['Certificate ID'] || !o['Certificate issued on'])) { // first time: stamp the ID and date
    var lock = LockService.getScriptLock();
    try {
      lock.waitLock(10000);
      if (!o['Certificate ID']) { o['Certificate ID'] = 'CERT-' + o['Registration ID'].substring(4); sheet.getRange(row, col_('Certificate ID')).setValue(o['Certificate ID']); }
      if (!o['Certificate issued on']) { o['Certificate issued on'] = nowStamp_().substring(0, 10); sheet.getRange(row, col_('Certificate issued on')).setValue(o['Certificate issued on']); }
    } finally { try { lock.releaseLock(); } catch (err) { /* not held */ } }
  }
  var paid = parseFloat(o['Amount paid (INR)']);
  return {
    ok: true,
    expiresAt: checked.expiresAt,
    profile: {
      registrationId: o['Registration ID'], registeredOn: o['Registration timestamp'],
      name: o['Student name'], email: o['Email'], whatsapp: o['WhatsApp'], city: o['City'],
      college: o['College'], gradYear: o['Graduation year'],
      enrollmentStatus: (o['Payment status'].toLowerCase() === 'paid' && (!o['Enrollment status'] || o['Enrollment status'] === 'Not enrolled')) ? 'Enrolled' : (o['Enrollment status'] || 'Not enrolled'),
      payment: {
        status: o['Payment status'] || 'Not paid', feeInr: COURSE_FEE_INR,
        amountInr: isNaN(paid) ? null : paid, paidOn: o['Payment date'], reference: o['Payment reference'],
        method: o['Verification method']
      },
      completion: o['Course completion status'] || 'Not started',
      certificate: { issued: issued, id: issued ? o['Certificate ID'] : '', issuedOn: issued ? o['Certificate issued on'] : '' }
    }
  };
}


/* ------------------------------------------------------------------ */
/* Razorpay payments                                                    */
/*                                                                      */
/* The browser never decides that someone has paid. The amount is fixed */
/* here, the order is created here with your secret key, and a payment  */
/* is marked Paid only after (1) its signature is valid AND (2) this    */
/* script asks Razorpay directly and sees a captured payment for the    */
/* right order and amount. The secret key never leaves this script.     */
/* ------------------------------------------------------------------ */
var RZP_API = 'https://api.razorpay.com/v1';

function rzpKeys_() {
  var p = PropertiesService.getScriptProperties();
  var id = String(p.getProperty('RAZORPAY_KEY_ID') || '').trim();
  var secret = String(p.getProperty('RAZORPAY_KEY_SECRET') || '').trim();
  if (!/^rzp_(test|live)_[A-Za-z0-9]{8,}$/.test(id) || secret.length < 10) return null;
  return { id: id, secret: secret, mode: id.indexOf('rzp_live_') === 0 ? 'live' : 'test' };
}

/** Calls the Razorpay API with your keys. Throws on any non-2xx answer. */
function rzp_(method, path, payload) {
  var k = rzpKeys_();
  if (!k) throw new Error('razorpay_not_configured');
  var opts = { method: method, headers: { Authorization: 'Basic ' + Utilities.base64Encode(k.id + ':' + k.secret) }, muteHttpExceptions: true };
  if (payload) { opts.contentType = 'application/json'; opts.payload = JSON.stringify(payload); }
  var res = UrlFetchApp.fetch(RZP_API + path, opts);
  var code = res.getResponseCode();
  var body = {};
  try { body = JSON.parse(res.getContentText()); } catch (err) { /* not JSON */ }
  if (code < 200 || code >= 300) throw new Error('razorpay_http_' + code);
  return body;
}

function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function rzpSignature_(orderId, paymentId, secret) { return hex_(Utilities.computeHmacSha256Signature(orderId + '|' + paymentId, secret)); }

/** Signed-in student -> { sheet, row, o } or { error } */
function studentRow_(token) {
  var checked = checkToken_(token);
  if (!checked.ok) return { error: { ok: false, code: checked.code } };
  var sheet = getSheet_();
  var row = findRowByValue_(sheet, 1, checked.registrationId, false);
  if (row < 0) return { error: { ok: false, code: 'invalid' } };
  var o = readRow_(sheet, row);
  if (o['Demo access status'].toLowerCase() !== 'granted') return { error: { ok: false, code: 'revoked' } };
  return { sheet: sheet, row: row, o: o };
}

function paymentState_(o) { return { status: o['Payment status'] || 'Not paid', method: o['Verification method'], feeInr: feeInr_() }; }
function isPaid_(o) { return String(o['Payment status']).toLowerCase() === 'paid'; }
function notConfigured_() { return { ok: false, code: 'payment_not_configured', error: 'Online payment is not set up yet. Please contact the instructor.' }; }

function createPaymentOrder_(b) {
  var r = studentRow_(b.token);
  if (r.error) return r.error;
  var keys = rzpKeys_();
  if (!keys) return notConfigured_();
  var regId = r.o['Registration ID'];
  if (isPaid_(r.o)) return { ok: false, code: 'already_paid', error: 'Your payment is already confirmed.' };
  if (!allow_('order:' + regId, 10, 3600)) { audit_(regId, 'rate_limited', 'createPaymentOrder'); return { ok: false, code: 'too_many', error: 'Too many attempts. Please wait a while and try again.' }; }

  var paise = Math.round(feeInr_() * 100);
  var order = null;
  var existing = r.o['Razorpay order ID'];
  if (/^order_[A-Za-z0-9]+$/.test(existing)) { // reuse an unpaid order instead of creating many
    try { var old = rzp_('get', '/orders/' + existing); if (old.status === 'created' && old.amount === paise && old.receipt === regId) order = old; } catch (err) { /* make a new one */ }
  }
  try {
    if (!order) {
      order = rzp_('post', '/orders', { amount: paise, currency: 'INR', receipt: regId, notes: { registration_id: regId } });
      r.sheet.getRange(r.row, col_('Razorpay order ID')).setValue(order.id);
      audit_(regId, 'order_created', order.id);
    }
  } catch (err) {
    console.error('order failed: ' + (err && err.message ? err.message : err));
    return { ok: false, code: 'payment_unavailable', error: 'We could not start the payment right now. Please try again in a moment.' };
  }
  return {
    ok: true, keyId: keys.id, mode: keys.mode, orderId: order.id, amount: paise, currency: 'INR',
    description: '36-day live Hackathon to DevOps & Cloud bootcamp (6 + 30 days)',
    prefill: { name: r.o['Student name'], email: r.o['Email'], contact: '+91' + r.o['WhatsApp'] }
  };
}

/** Confirms with Razorpay itself (never trusts the browser) and marks the row Paid. */
function confirmWithRazorpay_(sheet, row, o, orderId, paymentId) {
  var regId = o['Registration ID'];
  var paise = Math.round(feeInr_() * 100);
  var order = rzp_('get', '/orders/' + orderId);
  if (order.receipt !== regId || order.amount !== paise) { audit_(regId, 'payment_rejected', 'order does not belong to this registration or has the wrong amount'); return { ok: false, code: 'order_mismatch', error: 'This payment does not match your registration. Please contact the instructor.' }; }
  var pay = rzp_('get', '/payments/' + paymentId);
  if (pay.order_id !== orderId || pay.amount !== paise || pay.currency !== 'INR') { audit_(regId, 'payment_rejected', 'amount or order mismatch'); return { ok: false, code: 'amount_mismatch', error: 'The payment amount did not match. Please contact the instructor.' }; }
  if (pay.status === 'authorized') pay = rzp_('post', '/payments/' + paymentId + '/capture', { amount: paise, currency: 'INR' });
  if (pay.status !== 'captured') return { ok: false, code: 'not_captured', error: 'The payment has not been completed. If money was deducted, it is refunded automatically by your bank or Razorpay.' };

  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (err) { return { ok: false, code: 'busy', error: 'We are busy right now. Please try again in a moment.' }; }
  try {
    var last = sheet.getLastRow();
    for (var i = 2; i <= last; i++) { // one Razorpay payment can unlock one registration only
      if (i !== row && String(sheet.getRange(i, col_('Razorpay payment ID')).getValue()).trim() === paymentId) { audit_(regId, 'payment_reuse_blocked', paymentId); return { ok: false, code: 'payment_used', error: 'This payment was already used for another registration.' }; }
    }
    if (!isPaid_(readRow_(sheet, row))) {
      sheet.getRange(row, col_('Razorpay payment ID')).setValue(paymentId);
      applyPaymentApproved_(sheet, row, 'Razorpay', paise / 100, paymentId);
    }
  } finally { lock.releaseLock(); }
  return { ok: true };
}

function verifyPayment_(b) {
  var r = studentRow_(b.token);
  if (r.error) return r.error;
  var keys = rzpKeys_();
  if (!keys) return notConfigured_();
  var orderId = String(b.orderId || ''), paymentId = String(b.paymentId || ''), sig = String(b.signature || '').toLowerCase();
  if (!/^order_[A-Za-z0-9]{8,40}$/.test(orderId) || !/^pay_[A-Za-z0-9]{8,40}$/.test(paymentId) || !/^[a-f0-9]{64}$/.test(sig)) return { ok: false, code: 'invalid_payment', error: 'We could not read the payment details. Please try "Check payment status".' };
  var regId = r.o['Registration ID'];
  if (isPaid_(r.o)) return { ok: true, payment: paymentState_(r.o) };
  if (!safeEqual_(rzpSignature_(orderId, paymentId, keys.secret), sig)) { audit_(regId, 'bad_signature', ''); return { ok: false, code: 'invalid_signature', error: 'The payment could not be verified. If money was deducted, use "Check payment status".' }; }
  try {
    var res = confirmWithRazorpay_(r.sheet, r.row, r.o, orderId, paymentId);
    if (!res.ok) return res;
  } catch (err) {
    console.error('verify failed: ' + (err && err.message ? err.message : err));
    return { ok: false, code: 'verify_failed', error: 'We could not confirm the payment right now. If money was deducted, use "Check payment status" in a minute.' };
  }
  return { ok: true, payment: paymentState_(readRow_(r.sheet, r.row)) };
}

/** Lets a student recover when they paid but closed the page before the confirmation arrived. */
function checkPayment_(b) {
  var r = studentRow_(b.token);
  if (r.error) return r.error;
  if (!isPaid_(r.o) && rzpKeys_() && /^order_/.test(r.o['Razorpay order ID']) && allow_('chk:' + r.o['Registration ID'], 1, 10)) {
    reconcileRow_(r.sheet, r.row, r.o);
    r.o = readRow_(r.sheet, r.row);
  }
  return { ok: true, payment: paymentState_(r.o) };
}

function reconcileRow_(sheet, row, o) {
  try {
    var paise = Math.round(feeInr_() * 100);
    var items = (rzp_('get', '/orders/' + o['Razorpay order ID'] + '/payments').items) || [];
    for (var i = 0; i < items.length; i++) {
      var pay = items[i];
      if ((pay.status === 'captured' || pay.status === 'authorized') && pay.amount === paise) { return confirmWithRazorpay_(sheet, row, o, o['Razorpay order ID'], pay.id).ok; }
    }
  } catch (err) { console.error('reconcile failed: ' + (err && err.message ? err.message : err)); }
  return false;
}

/** Run from the editor, or add a time-driven trigger (every 10 minutes), to catch payments made without the page open. */
function reconcileAllPayments() {
  var sheet = getSheet_(), last = sheet.getLastRow(), fixed = 0;
  for (var r = 2; r <= last && r < 1002; r++) {
    var o = readRow_(sheet, r);
    if (o['Registration ID'] && !isPaid_(o) && /^order_/.test(o['Razorpay order ID']) && reconcileRow_(sheet, r, o)) fixed++;
  }
  Logger.log('Payments found and confirmed: ' + fixed);
  return fixed;
}

/** Marks the row Paid (Razorpay confirmation, or the admin menu). */
function applyPaymentApproved_(sheet, row, method, amount, reference) {
  var o = readRow_(sheet, row);
  sheet.getRange(row, col_('Payment status')).setValue('Paid');
  sheet.getRange(row, col_('Amount paid (INR)')).setValue(String(amount));
  sheet.getRange(row, col_('Payment date')).setValue(nowStamp_().substring(0, 10));
  sheet.getRange(row, col_('Payment reference')).setValue(reference || '');
  sheet.getRange(row, col_('Verification method')).setValue(method);
  if (!o['Enrollment status'] || o['Enrollment status'] === 'Not enrolled') sheet.getRange(row, col_('Enrollment status')).setValue('Enrolled');
  SpreadsheetApp.flush();
  audit_(o['Registration ID'], 'payment_verified', method);
}

/* ---- admin menu: for a payment made outside Razorpay (cash or bank transfer) ---- */
function onOpen() {
  try { SpreadsheetApp.getUi().createMenu('Bootcamp').addItem('Mark selected row as paid (manual)', 'markSelectedPaidManually').addToUi(); }
  catch (err) { /* not opened from a spreadsheet UI */ }
}
function markSelectedPaidManually() {
  var ui = SpreadsheetApp.getUi(), sheet = SpreadsheetApp.getActiveSheet();
  if (sheet.getName() !== SHEET_NAME) { ui.alert('Open the "' + SHEET_NAME + '" tab and click a student row first.'); return; }
  var row = sheet.getActiveRange().getRow();
  if (row < 2) { ui.alert('Click a student row (not the header) first.'); return; }
  var o = readRow_(sheet, row);
  if (isPaid_(o)) { ui.alert('This student is already marked as paid.'); return; }
  var a = ui.alert('Mark as paid?', 'Student: ' + o['Student name'] + '\nUse this ONLY if you received Rs ' + feeInr_() + ' outside Razorpay and can see it in your bank.', ui.ButtonSet.YES_NO);
  if (a !== ui.Button.YES) return;
  applyPaymentApproved_(sheet, row, 'Manual (admin)', feeInr_(), 'manual');
}
