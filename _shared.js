/**
 * Shared utilities for Play Console adapters.
 */

/** Build the base URL for a specific app in Play Console. */
export function appUrl(devId, appId, section, accIdx = 0) {
  return `https://play.google.com/console/u/${accIdx}/developers/${devId}/app/${appId}/${section}`;
}

/**
 * Wait for Angular + Play Console to finish loading.
 * Play Console is an Angular SPA — we need the main content area to be present.
 */
export async function waitForPlayConsole(page, timeoutMs = 15000) {
  // Wait for the Angular app shell to render
  await page.waitForFunction(
    () => {
      const host = document.querySelector('gpc-root, app-root, .console-root');
      return host !== null && !document.querySelector('.loading-overlay, gpc-loading-overlay');
    },
    { timeout: timeoutMs }
  );
  // Extra settle time for Angular zone to stabilize
  await page.waitForTimeout(1000);
}

/**
 * Click the primary Save button in Play Console.
 * Tries multiple selector patterns used across different PC pages.
 */
export async function clickSave(page) {
  const saveSelectors = [
    'button[data-testid="save-button"]',
    'button.save-button',
    'gpc-button[type="save"] button',
    'button:has-text("Save")',
    '.action-bar button[color="primary"]',
    'mat-toolbar button[color="primary"]',
  ];

  for (const selector of saveSelectors) {
    try {
      const btn = await page.$(selector);
      if (btn) {
        const isDisabled = await btn.evaluate(el => el.disabled || el.getAttribute('aria-disabled') === 'true');
        if (!isDisabled) {
          await btn.click();
          await page.waitForTimeout(1500);
          return true;
        }
      }
    } catch {
      // try next
    }
  }

  // Fallback: evaluate-based click on visible Save button
  const clicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const saveBtn = buttons.find(b =>
      (b.textContent?.trim() === 'Save' || b.textContent?.trim() === '保存') &&
      !b.disabled &&
      b.offsetParent !== null
    );
    if (saveBtn) { saveBtn.click(); return true; }
    return false;
  });

  if (!clicked) throw new Error('Could not find Save button on the page');
  await page.waitForTimeout(1500);
  return true;
}
