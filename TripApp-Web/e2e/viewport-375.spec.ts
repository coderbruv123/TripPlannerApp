import { test, expect } from '@playwright/test';

const pages = [
  { name: 'Home planner', path: '/' },
  { name: 'Trip results', path: '/trip?toName=Kathmandu&toLat=27.7172&toLon=85.3240&fromName=Pokhara&fromLat=28.2096&fromLon=83.9856&adults=2&children=0&budget=1000' },
];

test.use({ viewport: { width: 375, height: 812 } });

for (const p of pages) {
  test(`${p.name} has no horizontal overflow at 375x812`, async ({ page }) => {
    await page.goto(p.path, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  });
}
