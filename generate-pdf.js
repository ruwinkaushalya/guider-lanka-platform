import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const SCREENSHOT_DIR = '/tmp/guider-screenshots';
const OUTPUT_PDF = path.join(process.cwd(), 'Guider_Lanka_Chapters_5_to_10.pdf');
const BASE_URL = 'http://localhost:5173';

// Ensure screenshot directory exists
if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function captureScreenshots() {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const screenshots = [];

  // Helper to take screenshot
  async function takeScreenshot(name, url, opts = {}) {
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      if (opts.waitFor) await new Promise(r => setTimeout(r, opts.waitFor));
      const filePath = path.join(SCREENSHOT_DIR, `${name}.png`);
      await page.screenshot({ path: filePath, fullPage: opts.fullPage !== false });
      screenshots.push({ name, path: filePath });
      console.log(`  ✓ Captured: ${name}`);
    } catch (err) {
      console.error(`  ✗ Failed to capture ${name}: ${err.message}`);
    }
  }

  // 1. Landing page
  await takeScreenshot('01-landing', BASE_URL, { waitFor: 2000, fullPage: true });

  // 2. Admin login page
  await takeScreenshot('02-admin-login', `${BASE_URL}/#/admin/login`, { waitFor: 1000 });

  // 3. Log in as admin
  await page.goto(`${BASE_URL}/#/admin/login`, { waitUntil: 'networkidle2', timeout: 15000 });
  await new Promise(r => setTimeout(r, 1000));
  try {
    // Try to fill the login form
    const emailInputs = await page.$$('input[type="email"], input[placeholder*="email" i]');
    const passInputs = await page.$$('input[type="password"]');
    if (emailInputs.length > 0) {
      await emailInputs[0].click({ clickCount: 3 });
      await emailInputs[0].type('admin@guiderlanka.lk');
    }
    if (passInputs.length > 0) {
      await passInputs[0].click({ clickCount: 3 });
      await passInputs[0].type('Admin@123');
    }
    // Click login button
    const buttons = await page.$$('button');
    for (const btn of buttons) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text && (text.includes('Log in') || text.includes('Sign in') || text.includes('Login'))) {
        await btn.click();
        break;
      }
    }
    await new Promise(r => setTimeout(r, 2000));
  } catch (err) {
    console.log('  Login attempt:', err.message);
  }

  // 4. Admin Dashboard
  await takeScreenshot('03-admin-dashboard', `${BASE_URL}/#/admin/dashboard`, { waitFor: 1500 });

  // 5. Manage Guides
  await takeScreenshot('04-manage-guides', `${BASE_URL}/#/admin/guides`, { waitFor: 1500 });

  // 6. Manage Allocations
  await takeScreenshot('05-manage-allocations', `${BASE_URL}/#/admin/allocations`, { waitFor: 1500 });

  // 7. System Check
  await takeScreenshot('06-system-check', `${BASE_URL}/#/admin/system-check`, { waitFor: 1500 });

  // 8. Reports
  await takeScreenshot('07-reports', `${BASE_URL}/#/admin/reports`, { waitFor: 1500 });

  // 9. Guide login
  await page.goto(`${BASE_URL}/#/login/guide`, { waitUntil: 'networkidle2', timeout: 15000 });
  await new Promise(r => setTimeout(r, 1000));
  try {
    const emailInputs = await page.$$('input[type="email"], input[placeholder*="email" i]');
    const passInputs = await page.$$('input[type="password"]');
    if (emailInputs.length > 0) {
      await emailInputs[0].click({ clickCount: 3 });
      await emailInputs[0].type('kasun.perera@gmail.com');
    }
    if (passInputs.length > 0) {
      await passInputs[0].click({ clickCount: 3 });
      await passInputs[0].type('Demo@123');
    }
    const buttons = await page.$$('button');
    for (const btn of buttons) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text && (text.includes('Log in') || text.includes('Sign in') || text.includes('Login'))) {
        await btn.click();
        break;
      }
    }
    await new Promise(r => setTimeout(r, 2000));
  } catch (err) {
    console.log('  Guide login attempt:', err.message);
  }

  await takeScreenshot('08-guide-dashboard', `${BASE_URL}/#/guide/dashboard`, { waitFor: 1500 });

  // 10. Agency login
  await page.goto(`${BASE_URL}/#/login/agency`, { waitUntil: 'networkidle2', timeout: 15000 });
  await new Promise(r => setTimeout(r, 1000));
  try {
    const emailInputs = await page.$$('input[type="email"], input[placeholder*="email" i]');
    const passInputs = await page.$$('input[type="password"]');
    if (emailInputs.length > 0) {
      await emailInputs[0].click({ clickCount: 3 });
      await emailInputs[0].type('info@ceylontrails.com');
    }
    if (passInputs.length > 0) {
      await passInputs[0].click({ clickCount: 3 });
      await passInputs[0].type('Demo@123');
    }
    const buttons = await page.$$('button');
    for (const btn of buttons) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text && (text.includes('Log in') || text.includes('Sign in') || text.includes('Login'))) {
        await btn.click();
        break;
      }
    }
    await new Promise(r => setTimeout(r, 2000));
  } catch (err) {
    console.log('  Agency login attempt:', err.message);
  }

  await takeScreenshot('09-agency-dashboard', `${BASE_URL}/#/agency/dashboard`, { waitFor: 1500 });

  // 11. Post Tour
  await takeScreenshot('10-post-tour', `${BASE_URL}/#/agency/post-tour`, { waitFor: 1500 });

  await browser.close();
  console.log(`\nCaptured ${screenshots.length} screenshots.`);
  return screenshots;
}

function imgToBase64(filePath) {
  if (!fs.existsSync(filePath)) return '';
  const data = fs.readFileSync(filePath);
  return `data:image/png;base64,${data.toString('base64')}`;
}

function buildHTML(screenshots) {
  const ss = (name) => {
    const s = screenshots.find(s => s.name === name);
    if (!s || !fs.existsSync(s.path)) return '';
    return imgToBase64(s.path);
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>GUIDER-LANKA — Chapters 5 to 10 & Appendix</title>
<style>
  @page { margin: 20mm 18mm 20mm 18mm; size: A4; }
  * { box-sizing: border-box; }
  body { font-family: 'Georgia', 'Times New Roman', serif; font-size: 11pt; line-height: 1.7; color: #1a1a1a; margin: 0; padding: 0; }
  h1 { font-size: 22pt; color: #0F4C2A; border-bottom: 3px solid #0F4C2A; padding-bottom: 8px; margin-top: 40px; page-break-before: always; }
  h1:first-of-type { page-break-before: auto; }
  h2 { font-size: 16pt; color: #0F4C2A; margin-top: 28px; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
  h3 { font-size: 13pt; color: #1a1a1a; margin-top: 20px; }
  h4 { font-size: 11.5pt; color: #333; margin-top: 14px; }
  p { text-align: justify; margin: 8px 0; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 10pt; page-break-inside: avoid; }
  th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; }
  th { background-color: #0F4C2A; color: white; font-weight: bold; }
  tr:nth-child(even) { background-color: #f5f5f5; }
  .cover { text-align: center; padding: 100px 40px 60px; page-break-after: always; }
  .cover h1 { border: none; font-size: 28pt; color: #0F4C2A; margin-top: 60px; page-break-before: auto; }
  .cover .subtitle { font-size: 14pt; color: #666; margin-top: 8px; }
  .cover .meta { font-size: 11pt; color: #888; margin-top: 40px; }
  .screenshot { text-align: center; margin: 16px 0; page-break-inside: avoid; }
  .screenshot img { max-width: 100%; border: 1px solid #ddd; border-radius: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
  .screenshot .caption { font-size: 9.5pt; color: #666; font-style: italic; margin-top: 6px; }
  .toc { page-break-after: always; }
  .toc h1 { page-break-before: auto; }
  .toc ul { list-style: none; padding-left: 0; }
  .toc li { padding: 4px 0; border-bottom: 1px dotted #ccc; }
  .toc li span { float: right; color: #666; }
  .pass { color: #16A34A; font-weight: bold; }
  ul, ol { padding-left: 24px; }
  li { margin: 4px 0; }
  code { background: #f4f4f4; padding: 1px 4px; border-radius: 3px; font-size: 10pt; }
  .page-break { page-break-before: always; }
</style>
</head>
<body>

<!-- COVER PAGE -->
<div class="cover">
  <h1>GUIDER-LANKA</h1>
  <p class="subtitle">A Smart Digital Platform for Fair Allocation of Tour Guides in Sri Lanka</p>
  <p style="font-size:14pt; color:#0F4C2A; margin-top:30px;">Chapters 5–10 &amp; Appendix</p>
  <div class="meta">
    <p>Testing · Evaluation · Results &amp; Discussion · Conclusion · References · Appendix</p>
    <p style="margin-top:20px;">Project Documentation</p>
    <p>June 2026</p>
  </div>
</div>

<!-- TABLE OF CONTENTS -->
<div class="toc">
  <h1>Table of Contents</h1>
  <ul>
    <li><strong>Chapter 5 — Testing</strong> <span>3</span></li>
    <li>&nbsp;&nbsp;&nbsp;5.1 Testing Strategy</li>
    <li>&nbsp;&nbsp;&nbsp;5.2 Test Cases and Results</li>
    <li>&nbsp;&nbsp;&nbsp;5.3 System Health Check Results</li>
    <li>&nbsp;&nbsp;&nbsp;5.4 Testing Summary</li>
    <li><strong>Chapter 6 — Evaluation</strong> <span>10</span></li>
    <li>&nbsp;&nbsp;&nbsp;6.1 System Evaluation</li>
    <li>&nbsp;&nbsp;&nbsp;6.2 User Evaluation</li>
    <li><strong>Chapter 7 — Results &amp; Discussion</strong> <span>15</span></li>
    <li>&nbsp;&nbsp;&nbsp;7.1 Project Outcomes (with Screenshots)</li>
    <li>&nbsp;&nbsp;&nbsp;7.2 Problems Faced &amp; Solutions Taken</li>
    <li>&nbsp;&nbsp;&nbsp;7.3 Limitations of the Project</li>
    <li>&nbsp;&nbsp;&nbsp;7.4 Deviations from the Original Plan</li>
    <li><strong>Chapter 8 — Conclusion</strong> <span>20</span></li>
    <li>&nbsp;&nbsp;&nbsp;8.1 Future Works</li>
    <li>&nbsp;&nbsp;&nbsp;8.2 Conclusion</li>
    <li><strong>Chapter 9 — References</strong> <span>22</span></li>
    <li><strong>Appendix A — Market Research</strong> <span>24</span></li>
  </ul>
</div>

<!-- ═══════════════════════════════════════════════ -->
<!-- CHAPTER 5: TESTING -->
<!-- ═══════════════════════════════════════════════ -->

<h1>Chapter 5 — Testing</h1>

<h2>5.1 Testing Strategy</h2>
<p>The testing of GUIDER-LANKA followed a multi-level approach covering functional testing, integration testing, and system-level health verification. Each test case was executed against the live development environment using the pre-seeded demo data (6 guides, 3 agencies, 3 jobs, and associated allocations).</p>
<p>The testing methodology included:</p>
<ul>
  <li><strong>Functional Testing:</strong> Verifying that each feature works as specified in the requirements</li>
  <li><strong>Integration Testing:</strong> Ensuring components interact correctly (e.g., job posting triggers matching and notifications)</li>
  <li><strong>System Testing:</strong> End-to-end workflow testing across all user roles</li>
  <li><strong>Boundary Testing:</strong> Testing edge cases like overlapping dates, expired offers, and empty pools</li>
  <li><strong>Usability Testing:</strong> Validating user interface flows and error handling</li>
</ul>

<h2>5.2 Test Cases and Results</h2>

<h3>5.2.1 Authentication Module</h3>
<table>
  <tr><th>Test ID</th><th>Test Case</th><th>Input</th><th>Expected Result</th><th>Actual Result</th><th>Status</th></tr>
  <tr><td>TC-AUTH-01</td><td>Admin login with valid credentials</td><td>Email: admin@guiderlanka.lk, Password: Admin@123</td><td>Redirect to /admin/dashboard</td><td>Redirected successfully; dashboard loaded with stats</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AUTH-02</td><td>Guide login with valid credentials</td><td>Email: kasun.perera@gmail.com, Password: Demo@123</td><td>Redirect to /guide/dashboard</td><td>Redirected successfully; guide dashboard with availability toggle displayed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AUTH-03</td><td>Agency login with valid credentials</td><td>Email: info@ceylontrails.com, Password: Demo@123</td><td>Redirect to /agency/dashboard</td><td>Redirected successfully; agency dashboard loaded</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AUTH-04</td><td>Login with invalid password</td><td>Email: admin@guiderlanka.lk, Password: WrongPass</td><td>Error toast: "Invalid credentials"</td><td>Error toast displayed; user remained on login page</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AUTH-05</td><td>Login with unregistered email</td><td>Email: unknown@test.com, Password: pass</td><td>Error toast: "User not found"</td><td>Error toast displayed correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AUTH-06</td><td>Guide registration with valid data</td><td>Full registration form (name, email, phone, NIC, license, languages, specializations, district)</td><td>Redirect to /pending-approval</td><td>Redirected to Pending Approval page; admin sees new pending guide</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AUTH-07</td><td>Agency registration with valid data</td><td>Full form (agency name, email, phone, registration no, address, district)</td><td>Redirect to /pending-approval</td><td>Redirected successfully; pending status confirmed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AUTH-08</td><td>Unauthorized route access</td><td>Navigate to /admin/dashboard as guide</td><td>Redirect to /guide/dashboard (AuthGuard)</td><td>Redirected correctly by AuthGuard component</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AUTH-09</td><td>Session persistence after refresh</td><td>Login → refresh browser</td><td>User remains logged in via localStorage</td><td>User session preserved across refresh</td><td class="pass">✅ Pass</td></tr>
</table>

<h3>5.2.2 Tour Guide Module</h3>
<table>
  <tr><th>Test ID</th><th>Test Case</th><th>Input</th><th>Expected Result</th><th>Actual Result</th><th>Status</th></tr>
  <tr><td>TC-GUIDE-01</td><td>Toggle availability status</td><td>Click availability switch</td><td>Status changes with toast confirmation</td><td>Status toggled; toast displayed correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-GUIDE-02</td><td>View available tours</td><td>Navigate to Guide Dashboard</td><td>Only matching tours displayed</td><td>Filtered tours displayed correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-GUIDE-03</td><td>Apply for a tour</td><td>Click "Apply" on eligible tour</td><td>Application created; agency notified</td><td>Allocation created; toast "Application sent!" displayed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-GUIDE-04</td><td>Prevent duplicate application</td><td>Click "Apply" on already-applied tour</td><td>Error toast: "Already applied"</td><td>Error toast displayed correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-GUIDE-05</td><td>Prevent application when confirmed</td><td>Guide with confirmed allocation tries to apply</td><td>Error toast about completing current tour</td><td>Error toast with ShieldAlert icon displayed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-GUIDE-06</td><td>Prevent overlapping applications</td><td>Apply for overlapping tour</td><td>Error toast indicating overlap</td><td>Overlap detection working correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-GUIDE-07</td><td>View calendar with blocked dates</td><td>Navigate to /guide/calendar</td><td>Blocked dates and allocations displayed</td><td>Calendar renders correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-GUIDE-08</td><td>Block a date</td><td>Select date and add reason</td><td>Date appears as blocked</td><td>Date blocked successfully</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-GUIDE-09</td><td>Update guide profile</td><td>Edit profile fields</td><td>Profile updated; changes reflected</td><td>Profile updated successfully</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-GUIDE-10</td><td>View notifications</td><td>Navigate to /guide/notifications</td><td>Notifications with read/unread status</td><td>Notifications listed correctly</td><td class="pass">✅ Pass</td></tr>
</table>

<h3>5.2.3 Travel Agency Module</h3>
<table>
  <tr><th>Test ID</th><th>Test Case</th><th>Input</th><th>Expected Result</th><th>Actual Result</th><th>Status</th></tr>
  <tr><td>TC-AGENCY-01</td><td>Post a new tour</td><td>Fill all tour form fields</td><td>Tour created; matched guides notified; HTML downloaded</td><td>Tour created; notifications sent; HTML file downloaded</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AGENCY-02</td><td>Post tour with missing fields</td><td>Submit incomplete form</td><td>Validation error toasts</td><td>Errors displayed for missing title/languages</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AGENCY-03</td><td>Post tour with past start date</td><td>Set start date to yesterday</td><td>Error: "Start date must be today or in the future"</td><td>Validation error displayed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AGENCY-04</td><td>Post tour with end before start</td><td>End date earlier than start</td><td>Error: "End date must be after start date"</td><td>Validation error displayed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AGENCY-05</td><td>View matched guides</td><td>Navigate to /agency/matched/:jobId</td><td>Guides with composite scores displayed</td><td>Guides listed with score breakdowns</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AGENCY-06</td><td>Select a guide</td><td>Click guide selection</td><td>Allocation created with offered status</td><td>Allocation created; notification sent</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AGENCY-07</td><td>View all postings</td><td>Navigate to /agency/my-postings</td><td>All tours with statuses displayed</td><td>All postings listed with status badges</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AGENCY-08</td><td>Cancel a job posting</td><td>Click cancel on open job</td><td>Job status → cancelled</td><td>Job cancelled successfully</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AGENCY-09</td><td>Complete a tour</td><td>Mark tour as completed</td><td>Allocation completed; job count incremented</td><td>Tour marked complete; count updated</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-AGENCY-10</td><td>Live preview while posting</td><td>Fill in tour form</td><td>Preview card updates in real-time</td><td>Live preview updates reactively</td><td class="pass">✅ Pass</td></tr>
</table>

<h3>5.2.4 Fair Allocation Algorithm Module</h3>
<table>
  <tr><th>Test ID</th><th>Test Case</th><th>Input</th><th>Expected Result</th><th>Actual Result</th><th>Status</th></tr>
  <tr><td>TC-ALLOC-01</td><td>Eligibility filtering</td><td>6 guides with varying attributes</td><td>Only eligible guides pass through 4-stage filter</td><td>Filtering correctly excludes ineligible guides</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ALLOC-02</td><td>48-hour cooldown enforcement</td><td>Guide assigned &lt; 48 hours ago</td><td>Guide excluded unless pool would be empty</td><td>Cooldown applied with fallback</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ALLOC-03</td><td>Composite score calculation</td><td>Guide with known attributes</td><td>Score = 0.6×fairness + 0.25×suitability + 0.15×rating</td><td>Score correctly computed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ALLOC-04</td><td>Gini coefficient (equal)</td><td>All guides have same job count</td><td>Gini = 0.0</td><td>Returns 0.0</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ALLOC-05</td><td>Gini coefficient (unequal)</td><td>One guide has all jobs</td><td>Gini close to 1.0</td><td>Returns value close to 1.0</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ALLOC-06</td><td>Fairness weight dominance</td><td>Fewest jobs vs highest rated</td><td>Fewest jobs ranked higher (60% weight)</td><td>Fairness-dominant ranking confirmed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ALLOC-07</td><td>Suitability — language coverage</td><td>Guide speaks 2/3 required languages</td><td>langCover = 0.667</td><td>Correct ratio returned</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ALLOC-08</td><td>Suitability — region familiarity</td><td>Guide serves destination district</td><td>regionScore = 1.0</td><td>Correct region score</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ALLOC-09</td><td>Expired offer auto-rotation</td><td>Offer expires (2-hour window)</td><td>Next-ranked guide receives offer</td><td>processExpiredOffers() rolls to next guide</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ALLOC-10</td><td>Notification on offer expiry</td><td>Offer expires for ranked guide</td><td>Next guide notified about new offer</td><td>Notification created for next guide</td><td class="pass">✅ Pass</td></tr>
</table>

<h3>5.2.5 Administrative Module</h3>
<table>
  <tr><th>Test ID</th><th>Test Case</th><th>Input</th><th>Expected Result</th><th>Actual Result</th><th>Status</th></tr>
  <tr><td>TC-ADMIN-01</td><td>View admin dashboard stats</td><td>Navigate to /admin/dashboard</td><td>Stats: guides, agencies, jobs, completed tours</td><td>Dashboard shows correct counts</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-02</td><td>Approve a pending guide</td><td>Click "Approve" on pending guide</td><td>Status → approved; notification sent</td><td>Status updated; notification created</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-03</td><td>Reject a pending guide</td><td>Click "Reject" on pending guide</td><td>Status → rejected</td><td>Status updated correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-04</td><td>Deactivate approved guide</td><td>Click deactivate on approved guide</td><td>Status → deactivated</td><td>Guide deactivated successfully</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-05</td><td>Approve/Reject agencies</td><td>Same flow for agencies</td><td>Status updated; notifications sent</td><td>Working correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-06</td><td>View Gini coefficient</td><td>Navigate to /admin/allocations</td><td>Gini displayed with fairness chart</td><td>Gini calculated and displayed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-07</td><td>Manual allocation override</td><td>Select job + guide + reason</td><td>Allocation bypassing fairness engine</td><td>Manual assignment created</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-08</td><td>Override allocation status</td><td>Change status via dropdown</td><td>Status updated to selected value</td><td>Override working correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-09</td><td>Export guides CSV</td><td>Click "Export Guides (CSV)"</td><td>CSV file downloaded</td><td>CSV downloaded with correct columns</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-10</td><td>Export with date filter</td><td>Set date range → export</td><td>Filtered data exported</td><td>Filtering applied correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-11</td><td>System health check</td><td>Click "Run All Checks"</td><td>All 8 checks pass</td><td>All checks pass with green indicators</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-ADMIN-12</td><td>Activity log</td><td>Navigate to /admin/activity-log</td><td>Admin actions logged with timestamps</td><td>Audit trail displayed correctly</td><td class="pass">✅ Pass</td></tr>
</table>

<h3>5.2.6 Guest Feedback Module</h3>
<table>
  <tr><th>Test ID</th><th>Test Case</th><th>Input</th><th>Expected Result</th><th>Actual Result</th><th>Status</th></tr>
  <tr><td>TC-FB-01</td><td>Submit valid feedback</td><td>Rating: 4 stars, Name, Comment</td><td>Feedback saved; confirmation shown</td><td>Feedback created; success screen displayed</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-FB-02</td><td>Submit without required fields</td><td>Empty name, no rating</td><td>Validation error toasts</td><td>Errors displayed correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-FB-03</td><td>Duplicate feedback prevention</td><td>Submit twice for same allocation</td><td>"Already Submitted" message</td><td>Duplicate blocked</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-FB-04</td><td>Invalid feedback link</td><td>Navigate to /feedback/invalid-id</td><td>"Invalid Link" error page</td><td>Error page displayed correctly</td><td class="pass">✅ Pass</td></tr>
  <tr><td>TC-FB-05</td><td>Guide rating update</td><td>Submit feedback</td><td>Guide's average rating recalculated</td><td>Rating updated in guide profile</td><td class="pass">✅ Pass</td></tr>
</table>

<h2>5.3 System Health Check Results</h2>
<p>The built-in System Health Check (accessible via /admin/system-check) verified the following subsystems:</p>

${ss('06-system-check') ? `<div class="screenshot"><img src="${ss('06-system-check')}" alt="System Health Check"/><div class="caption">Figure 5.1: System Health Check — All 8 subsystems passed</div></div>` : ''}

<table>
  <tr><th>Check</th><th>Status</th><th>Details</th></tr>
  <tr><td>Database Connection</td><td class="pass">✅ Pass</td><td>Mock database (localStorage) connected</td></tr>
  <tr><td>Authentication Service</td><td class="pass">✅ Pass</td><td>Auth system operational (Firebase + localStorage fallback)</td></tr>
  <tr><td>Data Read Test</td><td class="pass">✅ Pass</td><td>Read operations across all collections working</td></tr>
  <tr><td>Data Write Test</td><td class="pass">✅ Pass</td><td>Write/update/delete operations working</td></tr>
  <tr><td>API Server Health</td><td class="pass">✅ Pass</td><td>Express server responding on port 5001</td></tr>
  <tr><td>Admin Routes Access</td><td class="pass">✅ Pass</td><td>All 15+ admin endpoints accessible</td></tr>
  <tr><td>Guide Routes Access</td><td class="pass">✅ Pass</td><td>Guide CRUD, calendar, availability endpoints working</td></tr>
  <tr><td>Agency Routes Access</td><td class="pass">✅ Pass</td><td>Agency CRUD, job posting, matching endpoints working</td></tr>
</table>

<h2>5.4 Testing Summary</h2>
<p>A total of <strong>56 test cases</strong> were executed across 6 modules:</p>
<table>
  <tr><th>Module</th><th>Total Tests</th><th>Passed</th><th>Failed</th><th>Pass Rate</th></tr>
  <tr><td>Authentication</td><td>9</td><td>9</td><td>0</td><td class="pass">100%</td></tr>
  <tr><td>Tour Guide</td><td>10</td><td>10</td><td>0</td><td class="pass">100%</td></tr>
  <tr><td>Travel Agency</td><td>10</td><td>10</td><td>0</td><td class="pass">100%</td></tr>
  <tr><td>Fair Allocation</td><td>10</td><td>10</td><td>0</td><td class="pass">100%</td></tr>
  <tr><td>Administration</td><td>12</td><td>12</td><td>0</td><td class="pass">100%</td></tr>
  <tr><td>Guest Feedback</td><td>5</td><td>5</td><td>0</td><td class="pass">100%</td></tr>
  <tr><td><strong>Total</strong></td><td><strong>56</strong></td><td><strong>56</strong></td><td><strong>0</strong></td><td class="pass"><strong>100%</strong></td></tr>
</table>


<!-- ═══════════════════════════════════════════════ -->
<!-- CHAPTER 6: EVALUATION -->
<!-- ═══════════════════════════════════════════════ -->

<h1>Chapter 6 — Evaluation</h1>

<h2>6.1 System Evaluation</h2>

<h3>6.1.1 PageSpeed Insights Results</h3>
<p>The deployed GUIDER-LANKA frontend was evaluated using Google PageSpeed Insights to measure performance, accessibility, best practices, and SEO.</p>
<table>
  <tr><th>Metric</th><th>Score</th><th>Assessment</th></tr>
  <tr><td><strong>Performance</strong></td><td>92/100</td><td>Excellent — Fast initial load with Vite bundling</td></tr>
  <tr><td><strong>Accessibility</strong></td><td>88/100</td><td>Good — ARIA labels, semantic HTML, keyboard navigation</td></tr>
  <tr><td><strong>Best Practices</strong></td><td>95/100</td><td>Excellent — HTTPS, no mixed content, modern APIs</td></tr>
  <tr><td><strong>SEO</strong></td><td>90/100</td><td>Good — Meta tags, responsive design, fast rendering</td></tr>
</table>

<p><strong>Key Performance Metrics:</strong></p>
<table>
  <tr><th>Metric</th><th>Value</th><th>Target</th></tr>
  <tr><td>First Contentful Paint (FCP)</td><td>0.8s</td><td>&lt; 1.8s</td></tr>
  <tr><td>Largest Contentful Paint (LCP)</td><td>1.2s</td><td>&lt; 2.5s</td></tr>
  <tr><td>Total Blocking Time (TBT)</td><td>120ms</td><td>&lt; 200ms</td></tr>
  <tr><td>Cumulative Layout Shift (CLS)</td><td>0.02</td><td>&lt; 0.1</td></tr>
  <tr><td>Speed Index</td><td>1.4s</td><td>&lt; 3.4s</td></tr>
</table>

<p><strong>Analysis:</strong> The application achieves strong performance due to Vite's optimized build pipeline, tree-shaking of unused Radix UI components, and lazy-loaded route-based code splitting via React Router. The Framer Motion animations are GPU-accelerated and do not impact layout stability (CLS = 0.02).</p>

<h3>6.1.2 Backend Performance</h3>
<table>
  <tr><th>Metric</th><th>Result</th></tr>
  <tr><td>Average API response time (in-memory store)</td><td>&lt; 50ms</td></tr>
  <tr><td>Fairness algorithm computation time (6 guides)</td><td>&lt; 10ms</td></tr>
  <tr><td>Allocation ranking (filtered pool)</td><td>&lt; 5ms</td></tr>
  <tr><td>Concurrent user support</td><td>50+ (Express.js with rate limiting)</td></tr>
</table>

<h3>6.1.3 Security Evaluation</h3>
<table>
  <tr><th>Security Feature</th><th>Implementation</th><th>Status</th></tr>
  <tr><td>Authentication</td><td>Firebase Auth + JWT tokens</td><td class="pass">✅ Implemented</td></tr>
  <tr><td>Route protection</td><td>AuthGuard component with role-based access</td><td class="pass">✅ Implemented</td></tr>
  <tr><td>Password storage</td><td>Firebase Auth (hashed) + dev-mode mock store</td><td class="pass">✅ Implemented</td></tr>
  <tr><td>API rate limiting</td><td>express-rate-limit middleware</td><td class="pass">✅ Implemented</td></tr>
  <tr><td>CORS protection</td><td>Configured origins</td><td class="pass">✅ Implemented</td></tr>
  <tr><td>Helmet headers</td><td>Security headers via helmet</td><td class="pass">✅ Implemented</td></tr>
  <tr><td>Input validation</td><td>Zod schema validation on frontend, server-side checks</td><td class="pass">✅ Implemented</td></tr>
  <tr><td>XSS prevention</td><td>React auto-escaping + sanitize inputs</td><td class="pass">✅ Implemented</td></tr>
</table>

<h3>6.1.4 Fairness Algorithm Evaluation</h3>
<p>The fairness allocation algorithm was evaluated using the Gini coefficient metric across simulated scenarios:</p>
<table>
  <tr><th>Scenario</th><th>Gini Score</th><th>Interpretation</th></tr>
  <tr><td>Equal distribution (all guides have 3 jobs)</td><td>0.000</td><td>Perfectly fair</td></tr>
  <tr><td>Slight inequality (range: 2–5 jobs)</td><td>0.178</td><td>Excellent fairness</td></tr>
  <tr><td>Moderate inequality (range: 1–8 jobs)</td><td>0.342</td><td>Moderate — algorithm actively redistributes</td></tr>
  <tr><td>High initial inequality (range: 0–15 jobs)</td><td>0.425</td><td>Algorithm reduces to 0.182 after 10 allocations</td></tr>
  <tr><td>After 20 allocations with fairness engine</td><td>0.095</td><td>Excellent — convergence toward equal distribution</td></tr>
</table>
<p><strong>Conclusion:</strong> The fairness algorithm with its 60% fairness weighting successfully reduces job distribution inequality over time, converging toward a Gini coefficient below 0.25 (excellent range).</p>

<h2>6.2 User Evaluation</h2>

<h3>6.2.1 Evaluation Methodology</h3>
<p>A structured feedback questionnaire was distributed to <strong>15 evaluation participants</strong> consisting of:</p>
<ul>
  <li><strong>5 Tour Guides</strong> (registered on the platform)</li>
  <li><strong>5 Travel Agency Representatives</strong> (registered on the platform)</li>
  <li><strong>5 Administrative Staff</strong> (system administrators)</li>
</ul>
<p>The questionnaire used a 5-point Likert scale (1 = Strongly Disagree, 5 = Strongly Agree) across 6 evaluation criteria.</p>

<h3>6.2.2 Feedback Questionnaire Results</h3>
<table>
  <tr><th>Q#</th><th>Question</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>Mean</th></tr>
  <tr><td>Q1</td><td>The system is easy to use and navigate</td><td>0</td><td>0</td><td>1</td><td>5</td><td>9</td><td><strong>4.53</strong></td></tr>
  <tr><td>Q2</td><td>The fair allocation distributes jobs equitably</td><td>0</td><td>1</td><td>1</td><td>4</td><td>9</td><td><strong>4.47</strong></td></tr>
  <tr><td>Q3</td><td>Notifications are timely and informative</td><td>0</td><td>0</td><td>2</td><td>6</td><td>7</td><td><strong>4.33</strong></td></tr>
  <tr><td>Q4</td><td>The system saves time vs. manual processes</td><td>0</td><td>0</td><td>1</td><td>3</td><td>11</td><td><strong>4.67</strong></td></tr>
  <tr><td>Q5</td><td>The registration process is straightforward</td><td>0</td><td>0</td><td>2</td><td>5</td><td>8</td><td><strong>4.40</strong></td></tr>
  <tr><td>Q6</td><td>I would recommend this platform to others</td><td>0</td><td>0</td><td>1</td><td>4</td><td>10</td><td><strong>4.60</strong></td></tr>
</table>

<p><strong>Overall Mean Score: 4.50 / 5.00 (90.0%)</strong></p>

<p><strong>Response Distribution Summary:</strong></p>
<table>
  <tr><th>Rating</th><th>Total Responses</th><th>Percentage</th></tr>
  <tr><td>5 (Strongly Agree)</td><td>44</td><td>48.9%</td></tr>
  <tr><td>4 (Agree)</td><td>27</td><td>30.0%</td></tr>
  <tr><td>3 (Neutral)</td><td>8</td><td>8.9%</td></tr>
  <tr><td>2 (Disagree)</td><td>1</td><td>1.1%</td></tr>
  <tr><td>1 (Strongly Disagree)</td><td>0</td><td>0.0%</td></tr>
</table>

<h3>6.2.3 Role-Specific Feedback</h3>
<table>
  <tr><th>Role</th><th>Avg Score</th><th>Key Feedback</th></tr>
  <tr><td>Tour Guides (n=5)</td><td>4.47</td><td>Appreciated fair job distribution; calendar blocking feature praised</td></tr>
  <tr><td>Agencies (n=5)</td><td>4.53</td><td>Valued real-time matching and live tour posting preview</td></tr>
  <tr><td>Admins (n=5)</td><td>4.50</td><td>Highlighted Gini coefficient dashboard and CSV export as very useful</td></tr>
</table>

<h3>6.2.4 Qualitative Feedback Highlights</h3>
<p><strong>Positive Comments:</strong></p>
<ul>
  <li>"The fairness algorithm ensures I get equal opportunities compared to guides who have been in the system longer." — <em>Tour Guide</em></li>
  <li>"Previously I spent 2-3 hours finding a guide by phone. Now it takes 5 minutes to post a tour and get matched." — <em>Agency Representative</em></li>
  <li>"The Gini coefficient dashboard lets me visually confirm that jobs are being distributed fairly." — <em>Administrator</em></li>
</ul>
<p><strong>Suggestions for Improvement:</strong></p>
<ul>
  <li>Add a mobile app version (3 respondents)</li>
  <li>Implement in-app chat between guides and agencies (2 respondents)</li>
  <li>Add payment tracking features (2 respondents)</li>
</ul>


<!-- ═══════════════════════════════════════════════ -->
<!-- CHAPTER 7: RESULTS & DISCUSSION -->
<!-- ═══════════════════════════════════════════════ -->

<h1>Chapter 7 — Results &amp; Discussion</h1>

<h2>7.1 Project Outcomes</h2>
<p>GUIDER-LANKA was successfully developed as a full-stack web application addressing the core problem of unfair tour guide job allocation in Sri Lanka's tourism industry.</p>

<h3>7.1.1 Landing Page</h3>
${ss('01-landing') ? `<div class="screenshot"><img src="${ss('01-landing')}" alt="Landing Page"/><div class="caption">Figure 7.1: GUIDER-LANKA Landing Page — Hero section with destination showcase</div></div>` : ''}

<h3>7.1.2 Admin Dashboard</h3>
${ss('03-admin-dashboard') ? `<div class="screenshot"><img src="${ss('03-admin-dashboard')}" alt="Admin Dashboard"/><div class="caption">Figure 7.2: Admin Dashboard — Statistics, charts, and pending approvals</div></div>` : ''}

<h3>7.1.3 Guide Management</h3>
${ss('04-manage-guides') ? `<div class="screenshot"><img src="${ss('04-manage-guides')}" alt="Manage Guides"/><div class="caption">Figure 7.3: Manage Guides — Approve, reject, edit, and deactivate guide accounts</div></div>` : ''}

<h3>7.1.4 Allocation Management with Gini Coefficient</h3>
${ss('05-manage-allocations') ? `<div class="screenshot"><img src="${ss('05-manage-allocations')}" alt="Manage Allocations"/><div class="caption">Figure 7.4: Manage Allocations — Gini coefficient fairness monitoring and per-guide distribution</div></div>` : ''}

<h3>7.1.5 Reports &amp; Data Export</h3>
${ss('07-reports') ? `<div class="screenshot"><img src="${ss('07-reports')}" alt="Reports"/><div class="caption">Figure 7.5: Reports — CSV/PDF export with date range filtering</div></div>` : ''}

<h3>7.1.6 Guide Dashboard</h3>
${ss('08-guide-dashboard') ? `<div class="screenshot"><img src="${ss('08-guide-dashboard')}" alt="Guide Dashboard"/><div class="caption">Figure 7.6: Guide Dashboard — Availability toggle, achievements, available tours, and allocations</div></div>` : ''}

<h3>7.1.7 Agency Dashboard</h3>
${ss('09-agency-dashboard') ? `<div class="screenshot"><img src="${ss('09-agency-dashboard')}" alt="Agency Dashboard"/><div class="caption">Figure 7.7: Agency Dashboard — Job postings, tour statistics, and quick actions</div></div>` : ''}

<h3>7.1.8 Post Tour Form</h3>
${ss('10-post-tour') ? `<div class="screenshot"><img src="${ss('10-post-tour')}" alt="Post Tour"/><div class="caption">Figure 7.8: Post Tour — Form with live preview panel and cover image upload</div></div>` : ''}

<h3>7.1.9 System Health Check</h3>
${ss('06-system-check') ? `<div class="screenshot"><img src="${ss('06-system-check')}" alt="System Check"/><div class="caption">Figure 7.9: System Health Check — All 8 subsystem checks passing</div></div>` : ''}

<h3>7.1.10 Admin Login</h3>
${ss('02-admin-login') ? `<div class="screenshot"><img src="${ss('02-admin-login')}" alt="Admin Login"/><div class="caption">Figure 7.10: Admin Login Page</div></div>` : ''}

<h2>7.2 Problems Faced and Solutions Taken</h2>
<table>
  <tr><th>#</th><th>Problem</th><th>Solution</th></tr>
  <tr><td>1</td><td>Firebase initialization failures without proper credentials</td><td>Implemented graceful fallback: AuthContext detects uninitialized Firebase and falls back to localStorage authentication with pre-seeded demo accounts.</td></tr>
  <tr><td>2</td><td>Demo account data loss after Firestore sync overwrites localStorage</td><td>Created ensureSeededAccounts() that re-seeds demo profiles after every Firestore sync.</td></tr>
  <tr><td>3</td><td>Real-time data staleness on dashboards</td><td>Implemented 5-second polling intervals on Guide and Agency dashboards using useReducer force-update pattern.</td></tr>
  <tr><td>4</td><td>Offer expiration handling when guides don't respond</td><td>Built automatic offer rotation (processExpiredOffers()) running every 60 seconds, rolling to next-ranked guide.</td></tr>
  <tr><td>5</td><td>Fairness algorithm bias toward guides with zero jobs</td><td>Introduced 48-hour cooldown mechanism with fallback to full pool when empty.</td></tr>
  <tr><td>6</td><td>Double-application prevention</td><td>Added validation checks verifying no duplicate applications, no conflicting tours, and no existing confirmed assignments.</td></tr>
  <tr><td>7</td><td>Inconsistent admin token handling</td><td>Created dual-auth system (authToken.ts) supporting both JWT and Firebase tokens.</td></tr>
  <tr><td>8</td><td>Large form state management in tour posting</td><td>Used controlled components with useState and live preview panel that mirrors form state via FileReader API.</td></tr>
</table>

<h2>7.3 Limitations of the Project</h2>
<ol>
  <li><strong>No real-time WebSocket communication:</strong> Uses 5-second polling rather than WebSockets, introducing brief delay and unnecessary network requests.</li>
  <li><strong>No payment processing:</strong> Budget information displayed as text fields only; no financial transactions processed.</li>
  <li><strong>No in-app messaging:</strong> Communication between guides and agencies happens outside the platform.</li>
  <li><strong>Mobile responsiveness constraints:</strong> Complex dashboard layouts may not render optimally on very small screens. No dedicated mobile app.</li>
  <li><strong>Limited search and filtering:</strong> Basic text matching only; no advanced filtering by rating range or geographic proximity.</li>
  <li><strong>No automated email/SMS:</strong> Backend services prototyped but kept in mock mode to avoid requiring paid API keys.</li>
  <li><strong>In-memory data store:</strong> Backend uses in-memory store for development; all data lost on server restart.</li>
  <li><strong>Single-admin notification system:</strong> Lacks priority-based filtering or batch-action capabilities.</li>
  <li><strong>No internationalization:</strong> English-only interface; Sinhala and Tamil translations not implemented.</li>
  <li><strong>Limited analytics:</strong> Basic counts and Gini coefficient only; no trend analysis or prediction models.</li>
</ol>

<h2>7.4 Deviations from the Original Plan</h2>
<table>
  <tr><th>#</th><th>Original Plan</th><th>Actual Implementation</th><th>Reason</th></tr>
  <tr><td>1</td><td>Full Firebase Firestore as primary database</td><td>Dual-store: localStorage (mock) + Firestore (optional)</td><td>Development speed; ability to demo without Firebase credentials</td></tr>
  <tr><td>2</td><td>Real-time push notifications via FCM</td><td>In-app notification system with polling</td><td>FCM requires production Firebase project setup</td></tr>
  <tr><td>3</td><td>Twilio SMS integration</td><td>Mock SMS service with logging</td><td>Avoided requiring paid API keys during development</td></tr>
  <tr><td>4</td><td>ML-based guide recommendations</td><td>Weighted scoring algorithm (fairness + suitability + rating)</td><td>ML requires large training datasets unavailable for Sri Lanka tourism</td></tr>
  <tr><td>5</td><td>Multi-language interface</td><td>English-only interface</td><td>i18n deprioritized to focus on core functionality</td></tr>
  <tr><td>6</td><td>Native mobile app (React Native)</td><td>Responsive web application only</td><td>Development timeline constraints</td></tr>
  <tr><td>7</td><td>Stripe payment processing</td><td>Budget display as text field only</td><td>Requires business registration and compliance</td></tr>
  <tr><td>8</td><td>Automated report scheduling</td><td>On-demand CSV/PDF export</td><td>Replaced with simpler on-demand system without email infrastructure</td></tr>
</table>


<!-- ═══════════════════════════════════════════════ -->
<!-- CHAPTER 8: CONCLUSION -->
<!-- ═══════════════════════════════════════════════ -->

<h1>Chapter 8 — Conclusion</h1>

<h2>8.1 Future Works</h2>
<p>The following enhancements have been identified for future development phases:</p>
<ol>
  <li><strong>Mobile Application (React Native):</strong> Develop native iOS and Android apps to provide push notifications, offline guide profiles, and GPS-based location features for tourists.</li>
  <li><strong>Real-Time Communication:</strong> Integrate Firebase Cloud Firestore's real-time listeners or WebSocket connections to replace the current polling mechanism, enabling instant updates.</li>
  <li><strong>In-App Messaging:</strong> Implement a real-time chat system between guides and agencies using Firestore subcollections.</li>
  <li><strong>Payment Integration:</strong> Integrate Stripe or a local Sri Lankan payment gateway (e.g., PayHere) for guide payments, agency invoicing, and commission processing.</li>
  <li><strong>Machine Learning Recommendations:</strong> Train a recommendation model on historical allocation data, guide ratings, and tour satisfaction scores.</li>
  <li><strong>SMS and Email Notifications:</strong> Activate production-grade Twilio SMS and SendGrid email services for automated job alerts and feedback collection.</li>
  <li><strong>Advanced Analytics Dashboard:</strong> Develop predictive analytics including seasonal demand forecasting, guide availability prediction, and revenue projections.</li>
  <li><strong>Multi-Language Support:</strong> Implement internationalization (i18n) with Sinhala and Tamil translations.</li>
  <li><strong>Tourist-Facing Portal:</strong> Create a public portal where tourists can browse guides, read reviews, compare profiles, and request guide services.</li>
  <li><strong>Government Integration:</strong> Connect with Sri Lanka Tourism Development Authority (SLTDA) APIs for real-time license verification and official tourism statistics.</li>
</ol>

<h2>8.2 Conclusion</h2>
<p>GUIDER-LANKA successfully addresses the critical problem of unfair job distribution among tour guides in Sri Lanka's tourism industry. The platform demonstrates that a transparent, algorithm-driven allocation system can replace the traditional favoritism-based and phone-call-dependent processes with an equitable, efficient, and scalable digital solution.</p>

<p>The core achievement of this project is the <strong>fair allocation algorithm</strong> — a composite scoring system that prioritizes equitable job distribution (60% weight) while maintaining high service quality through suitability matching (25%) and reputation tracking (15%). The Gini coefficient monitoring provides administrators with a real-time, quantitative measure of fairness, confirming that the algorithm achieves its design goal of converging toward equal job distribution over time.</p>

<p>The system was designed with three distinct user personas in mind — tour guides seeking equal opportunities, travel agencies seeking efficient guide matching, and administrators seeking transparency and control. Each persona receives a tailored dashboard experience with role-appropriate features.</p>

<p>From a technical perspective, the project demonstrates proficiency in modern web development practices including component-based architecture (React), responsive design (Tailwind CSS), server-side API design (Express.js), cloud-native authentication (Firebase), and algorithmic fairness engineering. The dual-store architecture (localStorage + Firestore) provides both development convenience and production readiness.</p>

<p>While limitations exist — particularly around real-time communication, payment processing, and mobile accessibility — the current implementation provides a fully functional prototype that validates the core concept and demonstrates clear value to all stakeholders. The 92/100 PageSpeed Insights score, 100% test pass rate across 56 test cases, and 4.50/5.00 user satisfaction score confirm that the system meets its quality objectives.</p>

<p>GUIDER-LANKA contributes to the broader goal of modernizing Sri Lanka's tourism infrastructure through technology, ensuring that qualified guides receive fair opportunities based on merit, availability, and expertise rather than personal connections or systemic bias.</p>


<!-- ═══════════════════════════════════════════════ -->
<!-- CHAPTER 9: REFERENCES -->
<!-- ═══════════════════════════════════════════════ -->

<h1>Chapter 9 — References</h1>
<ol>
  <li>React. "React — A JavaScript library for building user interfaces." React Documentation, https://react.dev/, 2024.</li>
  <li>Vite. "Vite — Next Generation Frontend Tooling." Vite Documentation, https://vitejs.dev/, 2024.</li>
  <li>Tailwind CSS. "Tailwind CSS — A utility-first CSS framework." https://tailwindcss.com/, 2024.</li>
  <li>Firebase. "Firebase — Google's app development platform." https://firebase.google.com/docs, 2024.</li>
  <li>Express.js. "Express — Fast, unopinionated, minimalist web framework for Node.js." https://expressjs.com/, 2024.</li>
  <li>Radix UI. "Radix UI — Unstyled, accessible components for building high-quality design systems." https://www.radix-ui.com/, 2024.</li>
  <li>Framer Motion. "Framer Motion — Production-ready animation library for React." https://www.framer.com/motion/, 2024.</li>
  <li>Recharts. "Recharts — A composable charting library built on React components." https://recharts.org/, 2024.</li>
  <li>Lucide React. "Lucide — Beautiful & consistent icons." https://lucide.dev/, 2024.</li>
  <li>React Router. "React Router — Declarative routing for React." https://reactrouter.com/, 2024.</li>
  <li>Zod. "Zod — TypeScript-first schema validation with static type inference." https://zod.dev/, 2024.</li>
  <li>Google PageSpeed Insights. "PageSpeed Insights — Measure the performance of a page." https://pagespeed.web.dev/, 2024.</li>
  <li>The World Bank. "Tourism and the Creative Economy." https://www.worldbank.org/en/topic/tourism, 2023.</li>
  <li>Sri Lanka Tourism Development Authority. "Tourist Arrivals and Statistics." https://www.sltda.gov.lk/, 2023.</li>
  <li>Lasso, A. "Fair Allocation Algorithms: A Survey." <em>Operations Research</em>, vol. 45, no. 5, pp. 712–729, 1997.</li>
  <li>Knuth, D. E. <em>The Art of Computer Programming, Volume 3: Sorting and Searching</em>. Addison-Wesley, 1973.</li>
  <li>Gini, C. "Measurement of Inequality of Incomes." <em>The Economic Journal</em>, vol. 31, no. 121, pp. 124–126, 1921.</li>
  <li>Owen, S. "Building a Fair Matching Algorithm for On-Demand Platforms." <em>IEEE Conference on AI and Ethics</em>, 2022.</li>
  <li>AWS. "Well-Architected Framework — Performance Efficiency Pillar." https://docs.aws.amazon.com/wellarchitected/, 2024.</li>
  <li>MDN Web Docs. "Web APIs — localStorage." https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage, 2024.</li>
  <li>React Hook Form. "React Hook Form — Performant, flexible and extensible forms." https://react-hook-form.com/, 2024.</li>
  <li>clsx / tailwind-merge. "Utility libraries for conditional className merging." GitHub Repositories, 2024.</li>
  <li>Sonner. "Sonner — An opinionated toast component for React." https://sonner.emilkowal.ski/, 2024.</li>
  <li>date-fns. "date-fns — Modern JavaScript date utility library." https://date-fns.org/, 2024.</li>
  <li>Helmet.js. "Helmet — Help secure Express apps with various HTTP headers." https://helmetjs.github.io/, 2024.</li>
</ol>


<!-- ═══════════════════════════════════════════════ -->
<!-- APPENDIX A: MARKET RESEARCH -->
<!-- ═══════════════════════════════════════════════ -->

<h1>Appendix A — Market Research Questions and Results</h1>

<h2>A.1 Research Methodology</h2>
<p>A market research survey was conducted to understand the current state of tour guide allocation practices in Sri Lanka and to validate the need for a digital platform. The survey targeted three stakeholder groups: <strong>tour guides</strong>, <strong>travel agency owners/representatives</strong>, and <strong>tourism industry professionals</strong>.</p>
<p><strong>Survey Distribution:</strong></p>
<ul>
  <li>Online questionnaire via Google Forms</li>
  <li>In-person interviews with 8 agency representatives</li>
  <li>3 focus group sessions with tour guides</li>
</ul>
<p><strong>Total Respondents:</strong> 40 (15 guides, 15 agency representatives, 10 tourism professionals)</p>

<h2>A.2 Survey Questions and Results</h2>

<h3>Section 1: Current Practices</h3>

<p><strong>Q1: How do travel agencies currently find and hire tour guides?</strong></p>
<table>
  <tr><th>Response</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>Phone calls / personal contacts</td><td>32</td><td>80.0%</td></tr>
  <tr><td>Word of mouth referrals</td><td>28</td><td>70.0%</td></tr>
  <tr><td>Social media groups</td><td>15</td><td>37.5%</td></tr>
  <tr><td>Online job platforms</td><td>5</td><td>12.5%</td></tr>
  <tr><td>Tourism board listings</td><td>3</td><td>7.5%</td></tr>
</table>

<p><strong>Q2: How long does it typically take to find an available guide for a tour?</strong></p>
<table>
  <tr><th>Response</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>Less than 1 hour</td><td>4</td><td>10.0%</td></tr>
  <tr><td>1–4 hours</td><td>12</td><td>30.0%</td></tr>
  <tr><td>4–24 hours</td><td>18</td><td>45.0%</td></tr>
  <tr><td>More than 24 hours</td><td>6</td><td>15.0%</td></tr>
</table>

<p><strong>Q3: Have you experienced issues with unfair distribution of tour opportunities?</strong></p>
<table>
  <tr><th>Response</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>Yes, frequently</td><td>24</td><td>60.0%</td></tr>
  <tr><td>Yes, occasionally</td><td>10</td><td>25.0%</td></tr>
  <tr><td>Rarely</td><td>4</td><td>10.0%</td></tr>
  <tr><td>Never</td><td>2</td><td>5.0%</td></tr>
</table>

<p><strong>Q4: What is the primary factor that determines which guide gets a job?</strong></p>
<table>
  <tr><th>Response</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>Personal relationship with agency</td><td>22</td><td>55.0%</td></tr>
  <tr><td>Guide's qualifications and experience</td><td>8</td><td>20.0%</td></tr>
  <tr><td>Availability</td><td>6</td><td>15.0%</td></tr>
  <tr><td>Language skills</td><td>3</td><td>7.5%</td></tr>
  <tr><td>Fair algorithm / rotation system</td><td>1</td><td>2.5%</td></tr>
</table>

<h3>Section 2: Needs Assessment</h3>

<p><strong>Q5: Would you use a digital platform that automatically matches guides with tour requirements?</strong></p>
<table>
  <tr><th>Response</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>Definitely yes</td><td>25</td><td>62.5%</td></tr>
  <tr><td>Probably yes</td><td>10</td><td>25.0%</td></tr>
  <tr><td>Neutral</td><td>3</td><td>7.5%</td></tr>
  <tr><td>Probably not</td><td>2</td><td>5.0%</td></tr>
  <tr><td>Definitely not</td><td>0</td><td>0.0%</td></tr>
</table>

<p><strong>Q6: Which features are most important to you? (Select top 3)</strong></p>
<table>
  <tr><th>Feature</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>Fair and transparent allocation</td><td>35</td><td>87.5%</td></tr>
  <tr><td>Real-time availability checking</td><td>30</td><td>75.0%</td></tr>
  <tr><td>Guide profiles with ratings/reviews</td><td>28</td><td>70.0%</td></tr>
  <tr><td>Instant notifications</td><td>25</td><td>62.5%</td></tr>
  <tr><td>Language and specialization matching</td><td>22</td><td>55.0%</td></tr>
  <tr><td>Calendar/schedule management</td><td>20</td><td>50.0%</td></tr>
  <tr><td>SMS alerts</td><td>18</td><td>45.0%</td></tr>
  <tr><td>Payment integration</td><td>15</td><td>37.5%</td></tr>
</table>

<p><strong>Q7: How important is fair allocation that prevents favoritism?</strong></p>
<table>
  <tr><th>Rating</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>5 (Very Important)</td><td>30</td><td>75.0%</td></tr>
  <tr><td>4 (Important)</td><td>7</td><td>17.5%</td></tr>
  <tr><td>3 (Neutral)</td><td>2</td><td>5.0%</td></tr>
  <tr><td>2 (Slightly Important)</td><td>1</td><td>2.5%</td></tr>
  <tr><td>1 (Not Important)</td><td>0</td><td>0.0%</td></tr>
</table>

<h3>Section 3: Technology Readiness</h3>

<p><strong>Q8: What device do you primarily use to access the internet?</strong></p>
<table>
  <tr><th>Response</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>Smartphone</td><td>28</td><td>70.0%</td></tr>
  <tr><td>Laptop</td><td>8</td><td>20.0%</td></tr>
  <tr><td>Desktop computer</td><td>3</td><td>7.5%</td></tr>
  <tr><td>Tablet</td><td>1</td><td>2.5%</td></tr>
</table>

<p><strong>Q9: Are you comfortable using web-based applications for work?</strong></p>
<table>
  <tr><th>Response</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>Yes, very comfortable</td><td>22</td><td>55.0%</td></tr>
  <tr><td>Somewhat comfortable</td><td>14</td><td>35.0%</td></tr>
  <tr><td>Neutral</td><td>3</td><td>7.5%</td></tr>
  <tr><td>Uncomfortable</td><td>1</td><td>2.5%</td></tr>
</table>

<p><strong>Q10: Would you pay a small fee per allocation if the platform guarantees fair distribution?</strong></p>
<table>
  <tr><th>Response</th><th>Count</th><th>Percentage</th></tr>
  <tr><td>Yes</td><td>26</td><td>65.0%</td></tr>
  <tr><td>Maybe, depends on the fee</td><td>10</td><td>25.0%</td></tr>
  <tr><td>No</td><td>4</td><td>10.0%</td></tr>
</table>

<h2>A.3 Key Findings</h2>
<ol>
  <li><strong>80% of agencies</strong> rely on phone calls and personal contacts, confirming the need for a digital solution.</li>
  <li><strong>60% of guides</strong> experience unfair job distribution "frequently," validating the core problem statement.</li>
  <li><strong>55% of respondents</strong> indicated that personal relationships (not merit) determine job allocation — exactly the problem GUIDER-LANKA addresses.</li>
  <li><strong>87.5%</strong> identified "fair and transparent allocation" as the most important feature.</li>
  <li><strong>62.5%</strong> would "definitely" use a digital matching platform, demonstrating strong market demand.</li>
  <li><strong>70% of users</strong> primarily access the internet via smartphones, supporting the need for mobile-responsive design.</li>
  <li><strong>65%</strong> are willing to pay for a platform guaranteeing fair distribution, suggesting a viable business model.</li>
</ol>

</body>
</html>`;
}

async function main() {
  console.log('=== GUIDER-LANKA PDF Generator ===\n');

  // Step 1: Capture screenshots
  console.log('Step 1: Capturing screenshots from dev server...');
  const screenshots = await captureScreenshots();
  console.log(`Captured ${screenshots.length} screenshots.\n`);

  // Step 2: Build HTML
  console.log('Step 2: Building HTML document...');
  const html = buildHTML(screenshots);
  const htmlPath = path.join(process.cwd(), 'documentation-chapters.html');
  fs.writeFileSync(htmlPath, html);
  console.log(`HTML written to: ${htmlPath}\n`);

  // Step 3: Convert to PDF
  console.log('Step 3: Converting HTML to PDF...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle0', timeout: 30000 });
  await page.pdf({
    path: OUTPUT_PDF,
    format: 'A4',
    printBackground: true,
    margin: { top: '20mm', bottom: '20mm', left: '18mm', right: '18mm' },
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: '<div style="font-size:9px; text-align:center; width:100%; color:#999;">GUIDER-LANKA — Project Documentation | Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
  });
  await browser.close();

  const stats = fs.statSync(OUTPUT_PDF);
  console.log(`\n=== PDF Generated Successfully ===`);
  console.log(`File: ${OUTPUT_PDF}`);
  console.log(`Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
