const { chromium } = require("playwright");
const SHOT_DIR = "C:/Users/LEGION/AppData/Local/Temp/claude/d--loksewaplus/622ce061-10ca-42a7-b7dc-18e6d110e8e8/scratchpad";
const STUDENT_EMAIL = "loksewaplus.student1@gmail.com";
const STUDENT_PASSWORD = "StudentTest@123456";
const ATTEMPT_ID = process.argv[2];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  try {
    await page.goto("http://localhost:3000/signin", { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', STUDENT_EMAIL);
    await page.fill('input[type="password"]', STUDENT_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/(app|admin)/, { timeout: 15000 });

    await page.goto(`http://localhost:3000/app/result/${ATTEMPT_ID}`, { waitUntil: "load" });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SHOT_DIR}/result-evaluated.png` });

    await page.goto(`http://localhost:3000/app/review/${ATTEMPT_ID}`, { waitUntil: "load" });
    await page.waitForTimeout(1500);
    // navigate to the subjective question (should be last, index 2)
    await page.click('button:has-text("Next")').catch(() => {});
    await page.click('button:has-text("Next")').catch(() => {});
    await page.screenshot({ path: `${SHOT_DIR}/review-subjective.png` });
  } finally {
    await browser.close();
  }
})();
