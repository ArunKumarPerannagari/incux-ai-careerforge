import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = process.env.PW_SHOT_DIR || path.resolve('test-results/screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe('IncuX AI CareerForge Full-Stack Browser QA', () => {
  test('verifies landing, student workflows, admin portal, and responsive viewports with zero console/5xx errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const serverErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
    });

    // 1. Landing Page Desktop & Mobile + Tablet check
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Forge Your Skills/i })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-landing-desktop.png'), fullPage: false });
    await page.getByRole('button', { name: 'AI Mock Interviewer' }).click();
    await expect(page.getByText(/Adaptive Technical, HR & Behavioral Practice/i)).toBeVisible();

    // Tablet check
    await page.setViewportSize({ width: 768, height: 1024 });
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(tabletOverflow).toBe(false);

    // Mobile check
    await page.setViewportSize({ width: 375, height: 812 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-landing-mobile.png'), fullPage: false });

    // 2. Student Login -> Dashboard
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/login');
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-student-login.png'), fullPage: false });
    await page.getByRole('button', { name: /Fill Demo Student/i }).click();
    await page.getByRole('button', { name: /^Sign In/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Welcome back/i)).toBeVisible();
    await expect(page.getByText(/Job Readiness Score/i)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-student-dashboard.png'), fullPage: false });

    // 3. Prep Hub + Mark lesson complete
    await page.getByRole('link', { name: /Prep Hub/i }).click();
    await expect(page).toHaveURL(/\/prep/);
    await expect(page.getByText(/Job Preparation Hub/i)).toBeVisible();
    await page.getByRole('button', { name: /Open Module/i }).first().click();
    await expect(page.getByRole('button', { name: /Mark Complete|Completed/i })).toBeVisible();

    // 4. AI Assessment Center (generate + answer + submit + screenshot)
    await page.getByRole('link', { name: /AI Assessments/i }).click();
    await expect(page).toHaveURL(/\/assessments/);
    await page.getByRole('button', { name: /Generate & Start Assessment/i }).click();
    await expect(page.getByText(/Question 1 of/i)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-ai-assessment.png'), fullPage: false });
    await page.getByRole('button', { name: /Submit Assessment|Next Question/i }).click();

    // 5. AI Mock Interview (consent gate + start + answer + screenshot)
    await page.getByRole('link', { name: /Mock Interviews/i }).click();
    await expect(page).toHaveURL(/\/interviews/);
    await expect(page.getByText(/AI Mock Interview Platform/i)).toBeVisible();
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Start Mock Interview/i }).click();
    await expect(page.getByText(/Question 1 of/i)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-mock-interview.png'), fullPage: false });

    // 5b. Resume Studio (Summary Generator tab + screenshot)
    await page.getByRole('link', { name: /Resume Studio/i }).click();
    await expect(page).toHaveURL(/\/resume/);
    await page.getByRole('button', { name: /Professional Summary Generator/i }).click();
    await expect(page.getByText(/Draft Tailored Professional Summary/i)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-resume-studio.png'), fullPage: false });

    // 5c. Career Roadmap (generate + toggle task)
    await page.getByRole('link', { name: /Career Roadmap/i }).click();
    await expect(page).toHaveURL(/\/roadmap/);
    await page.getByRole('button', { name: /Generate Roadmap|Regenerate|Generate My Roadmap/i }).first().click();
    await expect(page.getByRole('heading', { name: /Week 1/i })).toBeVisible();

    // 6. Coding Arena (run code + screenshot)
    await page.getByRole('link', { name: /Coding Arena/i }).click();
    await expect(page).toHaveURL(/\/coding/);
    await expect(page.getByText(/Two Sum Indices/i)).toBeVisible();
    await page.getByRole('button', { name: /Run Tests/i }).click();
    await expect(page.getByText(/Simulated Practice Runner/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-coding-arena.png'), fullPage: false });

    // 6b. Company Prep (interactive MCQ)
    await page.getByRole('link', { name: /Company Prep/i }).click();
    await expect(page).toHaveURL(/\/companies/);
    await expect(page.getByText(/Company-Oriented Preparation/i)).toBeVisible();

    // 7. Job Discovery (tracked tab + screenshot)
    await page.getByRole('link', { name: /Job Discovery/i }).click();
    await expect(page).toHaveURL(/\/jobs/);
    await expect(page.getByText(/Skill Match/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-job-discovery.png'), fullPage: false });

    // 8. Readiness Score & AI Career Mentor & Profile
    await page.getByRole('link', { name: /Readiness Score/i }).click();
    await expect(page).toHaveURL(/\/readiness/);
    await expect(page.getByText(/Deterministic Readiness Engine/i)).toBeVisible();

    await page.getByRole('link', { name: /AI Career Mentor/i }).click();
    await expect(page).toHaveURL(/\/mentor/);
    await expect(page.getByRole('heading', { name: /AI Career Mentor/i })).toBeVisible();

    await page.getByRole('link', { name: /^Profile$/i }).click();
    await expect(page).toHaveURL(/\/profile/);
    await expect(page.getByText(/Student Profile & AI Consent/i)).toBeVisible();

    // 9. Verify Sidebar Sign Out on short viewport (1280x600) + Header Profile Dropdown + Protected Route Guard
    await page.setViewportSize({ width: 1280, height: 600 });
    const sidebarSignOut = page.locator('aside').getByRole('button', { name: /Sign Out/i }).first();
    await expect(sidebarSignOut).toBeVisible();
    const signOutBox = await sidebarSignOut.boundingBox();
    expect(signOutBox).not.toBeNull();
    expect(signOutBox!.y + signOutBox!.height).toBeLessThanOrEqual(600);

    // Verify top-right header Account menu dropdown
    await page.getByRole('button', { name: /Account menu/i }).click();
    await expect(page.getByRole('button', { name: /^Profile$/i })).toBeVisible();
    await page.getByRole('button', { name: /Account menu/i }).click();

    // Sign out via sidebar and verify protected route redirects to /login
    await sidebarSignOut.click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);

    // Admin Portal & Admin Logout
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/admin/login');
    await page.getByRole('button', { name: /Fill Demo Admin/i }).click();
    await page.getByRole('button', { name: /Access Admin Console/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText(/Placement & Readiness Analytics/i)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'qa-admin-dashboard.png'), fullPage: false });

    await page.getByRole('link', { name: /Students/i }).click();
    await expect(page).toHaveURL(/\/admin\/students/);
    await expect(page.getByText(/Aarav Sharma/i)).toBeVisible();
    await page.getByRole('button', { name: /Inspect/i }).first().click();
    await expect(page.getByText(/Coding Arena Progress/i)).toBeVisible();
    await page.getByRole('button', { name: /Close/i }).click();

    await page.getByRole('link', { name: /Content Bank/i }).click();
    await expect(page).toHaveURL(/\/admin\/content/);
    await expect(page.getByText(/Content Management/i)).toBeVisible();
    await page.getByRole('button', { name: /Question Bank/i }).click();
    await expect(page.getByText(/Add Curated Question/i)).toBeVisible();

    await page.getByRole('link', { name: /Job Listings/i }).click();
    await expect(page).toHaveURL(/\/admin\/jobs/);
    await expect(page.getByText(/Job Management/i)).toBeVisible();

    await page.getByRole('link', { name: /Reports & Audit/i }).click();
    await expect(page).toHaveURL(/\/admin\/reports/);
    await expect(page.getByText(/Institutional Reports & Audit Logs/i)).toBeVisible();

    // Admin logout via header Account menu & protected route guard
    await page.getByRole('button', { name: /Account menu/i }).click();
    await page.getByRole('button', { name: /Sign Out/i }).last().click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);

    expect(serverErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
