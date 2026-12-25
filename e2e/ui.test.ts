import { test, expect } from '@playwright/test';

test.describe('EcoChem Escape 3D — UI', () => {
  test('loads, shows intro and starts the game', async ({ page }) => {
    await page.goto('/');
    const intro = page.locator('.intro-layer');
    await expect(intro).toBeVisible();
    await expect(page.locator('[data-intro="start"]')).toBeVisible();

    await page.locator('[data-intro="start"]').click();

    // Boot screen appears while Three.js world loads.
    await expect(page.locator('.boot-layer')).toBeVisible();
    await expect(page.locator('.boot-layer')).toBeHidden({ timeout: 30000 });

    // World canvas replaces intro.
    await expect(page.locator('.scene-canvas')).toBeVisible();
    await expect(intro).toBeHidden();
  });

  test('start hides intro immediately once the world is ready', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.boot-layer')).toBeHidden({ timeout: 30000 });
    const intro = page.locator('.intro-layer');
    await expect(intro).toBeVisible();

    await page.locator('[data-intro="start"]').click();
    await expect(intro).toBeHidden({ timeout: 1000 });
  });

  test('switches language through the menu', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-intro="start"]').click();
    await expect(page.locator('.boot-layer')).toBeHidden({ timeout: 30000 });

    await page.locator('.hud-btn[data-hud="menu"]').click();
    const modal = page.locator('.overlay .modal');
    await expect(modal).toBeVisible();

    await page.locator('[data-action="lang"][data-lang="en"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.locator('[data-action="lang"][data-lang="id"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'id');

    // Close menu via backdrop.
    await page.locator('.overlay').click({ position: { x: 50, y: 50 } });
    await expect(modal).toBeHidden();
  });

  test('opens and closes the help modal with Escape', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-intro="help"]').click();

    const modal = page.locator('.overlay .modal[data-kind="help"]');
    await expect(modal).toBeVisible();
    await expect(page.locator('.help-grid')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });

  test('shows station directory and sample tray from menu', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-intro="start"]').click();
    await expect(page.locator('.boot-layer')).toBeHidden({ timeout: 30000 });

    await page.locator('.hud-btn[data-hud="stations"]').click();
    await expect(page.locator('.overlay .modal[data-kind="stations"]')).toBeVisible();
    await expect(page.locator('.station-list .station-row').first()).toBeVisible();
    await page.keyboard.press('Escape');

    await page.locator('.hud-btn[data-hud="tray"]').click();
    await expect(page.locator('.overlay .modal[data-kind="tray"]')).toBeVisible();
    await expect(page.locator('.tray-grid')).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('shows the D-pad on mobile viewports', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.dpad')).toBeVisible();
  });

  test('hides the D-pad on desktop viewports', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.dpad')).toBeHidden();
  });
});
