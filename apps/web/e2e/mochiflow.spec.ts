import fs from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

async function dismissOnboarding(page: Page) {
  const skipBtn = page.getByRole('button', { name: 'Bỏ qua' }).last();
  await expect(skipBtn).toBeVisible();
  await skipBtn.click();
  await expect(page.getByText('Chào mừng đến với MochiFlow!')).toBeHidden();
}

async function openHandoffAfterGenerate(page: Page) {
  const rawTab = page.getByRole('button', { name: 'Raw .md' });
  const skipBtn = page.getByRole('button', { name: 'Bỏ qua' });
  await Promise.race([
    rawTab.waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined),
    skipBtn.waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined),
  ]);
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click().catch(() => undefined);
  }
  await expect(rawTab).toBeVisible();
}

function collectErrors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  return { pageErrors, consoleErrors };
}

test.describe('MochiFlow Release 1 E2E Verification Suite', () => {
  test('Desktop 1440x900: template, Vietnamese edit, playtest condition+loop, and .md download', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Onboarding renders above 3D <Html> chips and closes cleanly
    await dismissOnboarding(page);

    // Load template containing both condition + loop
    await page.getByRole('button', { name: 'Mẫu sẵn' }).click();
    await page.getByRole('button', { name: /Học Ngoại ngữ & Sửa Bài viết/i }).click();

    // Verify Vietnamese diacritics in project title input
    const titleInput = page.getByLabel('Tên dự án skill...');
    await titleInput.fill('Luyện Viết Tiếng Việt — MochiFlow Test');
    await expect(titleInput).toHaveValue('Luyện Viết Tiếng Việt — MochiFlow Test');

    // Run Playtest traversing condition + loop + completion
    await page.getByRole('button', { name: 'Chạy thử' }).click();
    const playtestPanel = page.getByRole('region', { name: 'Chơi thử cùng bé Mochi' });
    await expect(playtestPanel).toBeVisible();

    let sawBranch = false;
    let sawLoop = false;
    for (let step = 0; step < 25; step++) {
      if (
        await playtestPanel.getByText('Hoàn thành! Sơ đồ chạy mượt từ đầu tới cuối.').isVisible()
      ) {
        break;
      }
      if (await playtestPanel.getByText('Chọn nhánh để chạy thử:').isVisible()) {
        sawBranch = true;
        const firstBranchBtn = playtestPanel.locator('button', { hasText: '—' }).first();
        if (await firstBranchBtn.isVisible()) {
          await firstBranchBtn.click();
        } else {
          await playtestPanel.locator('div.grid > button').first().click();
        }
        continue;
      }
      const loopContinue = playtestPanel.getByRole('button', { name: 'Lặp thêm 1 vòng' });
      const loopBreak = playtestPanel.getByRole('button', { name: 'Thoát vòng lặp' });
      if (await loopBreak.isVisible()) {
        if (!sawLoop) {
          sawLoop = true;
          await loopContinue.click();
        } else {
          await loopBreak.click();
        }
        continue;
      }
      const nextBtn = playtestPanel.getByRole('button', { name: 'Bước tiếp theo' });
      if (await nextBtn.isVisible()) {
        await nextBtn.click();
      }
    }

    expect(sawBranch).toBe(true);
    expect(sawLoop).toBe(true);
    await expect(
      playtestPanel.getByText('Hoàn thành! Sơ đồ chạy mượt từ đầu tới cuối.'),
    ).toBeVisible();

    // Generate & verify Handoff modal + download .md
    await playtestPanel.getByRole('button', { name: 'Xuất .md', exact: true }).click();
    await openHandoffAfterGenerate(page);

    await expect(
      page.getByRole('heading', { name: 'Luyện Viết Tiếng Việt — MochiFlow Test' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xem đẹp' })).toBeVisible();
    await expect(page.getByText(/<step>/i).first()).toBeVisible();
    await expect(page.getByText(/<loop>/i).first()).toBeVisible();

    await page.getByRole('button', { name: 'Raw .md' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Tải file .md' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.md$/);

    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const markdown = await fs.readFile(downloadPath!, 'utf8');

    expect(markdown).toContain('<role_and_context>');
    expect(markdown).toContain('<strict_handshake>');
    expect(markdown).toContain('DỪNG LẠI CHỜ');
    expect(markdown).toContain('<operating_rules>');
    expect(markdown).toContain('Khóa ngôn ngữ');
    expect(markdown).toContain('<workflow>');
    expect(markdown).toContain('<condition ');
    expect(markdown).toContain('<loop ');
    expect(markdown).toContain('<break_condition>');
    expect(markdown).toContain('NHẮC NHỞ VÒNG LẶP');
    expect(markdown).toContain('DỪNG CHỜ PHẢN HỒI');
    expect(markdown).toContain('DỪNG DUYỆT (CHECKPOINT)');
    expect(markdown).toContain('<output_format>');

    expect(errors.pageErrors).toEqual([]);
    expect(errors.consoleErrors).toEqual([]);
  });

  test('Cross-device round-trip Desktop 1440x900 <-> Mobile 390x844 via IndexedDB', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await dismissOnboarding(page);

    const desktopTitle = page.getByLabel('Tên dự án skill...');
    await desktopTitle.fill('Đồng bộ PC Mobile Tiếng Việt');
    await page.waitForTimeout(500);

    // Switch to Mobile viewport and reload from IndexedDB
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(
      page.getByRole('navigation').getByRole('button', { name: 'Bản đồ 3D' }),
    ).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);

    const mobileTitle = page.getByLabel('Tên dự án skill...');
    await expect(mobileTitle).toHaveValue('Đồng bộ PC Mobile Tiếng Việt');

    // Add an AI Action step on Mobile and rename it in the bottom sheet
    await page.getByRole('button', { name: 'Thêm bước tại đây' }).first().click();
    await page.getByRole('button', { name: '+ AI xử lý' }).click();

    const stepTitleInput = page.locator('#mf-step-title');
    if (!(await stepTitleInput.isVisible())) {
      await page
        .getByRole('button', { name: /AI xử lý/i })
        .first()
        .click();
    }
    await expect(stepTitleInput).toBeVisible();
    await stepTitleInput.fill('Bước sửa từ Mobile');
    await page.getByRole('button', { name: 'Đóng' }).click();
    await page.waitForTimeout(500);

    // Return to Desktop viewport and reload
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(page.getByLabel('Tên dự án skill...')).toHaveValue('Đồng bộ PC Mobile Tiếng Việt');
    await page.getByRole('button', { name: 'Xuất .md', exact: true }).click();
    await openHandoffAfterGenerate(page);
    await page.getByRole('button', { name: 'Raw .md' }).click();

    const preText = await page.locator('pre').textContent();
    expect(preText).toContain('Bước sửa từ Mobile');
    expect(errors.pageErrors).toEqual([]);
    expect(errors.consoleErrors).toEqual([]);
  });

  test('WebGL fault injection auto-falls back to 2D canvas without losing data', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        contextId: string,
        ...args: unknown[]
      ): RenderingContext | null {
        if (contextId === 'webgl' || contextId === 'webgl2' || contextId === 'experimental-webgl') {
          return null;
        }
        return original.apply(this, [contextId, ...args] as Parameters<typeof original>);
      };
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await dismissOnboarding(page);

    await expect(
      page.getByText(
        'Đang dùng chế độ 2D nhẹ nhàng (an toàn cho thiết bị yếu hoặc không hỗ trợ WebGL).',
      ),
    ).toBeVisible();
    await page.getByRole('button', { name: /START/i }).first().click();
    await expect(page.locator('#mf-step-title')).toBeVisible();

    await page.getByRole('button', { name: 'Xuất .md', exact: true }).click();
    await openHandoffAfterGenerate(page);
    await page.getByRole('button', { name: 'Raw .md' }).click();
    const preText = await page.locator('pre').textContent();
    expect(preText).toContain('<workflow>');
    expect(errors.pageErrors).toEqual([]);
  });

  test('Offline PWA: Service Worker caches app shell, manifest valid, generates .md offline', async ({
    page,
    context,
  }) => {
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await dismissOnboarding(page);

    // Check manifest and PNG icons return 200
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      icons: Array<{ src: string; purpose?: string }>;
    };
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
    for (const icon of manifest.icons) {
      const iconRes = await page.request.get(icon.src);
      expect(iconRes.status(), `Icon ${icon.src} failed`).toBe(200);
    }

    // Wait for Workbox SW activation
    const swActive = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    expect(swActive).toBe(true);

    // Reload once under SW control before going offline so controller claims page
    await page.reload({ waitUntil: 'networkidle' });

    // Go offline and verify full authoring + .md generation
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(
      page.getByRole('navigation').getByRole('button', { name: 'Bản đồ 3D' }),
    ).toBeVisible();
    await expect(page.getByText('Đang offline — dữ liệu lưu an toàn trên máy')).toBeVisible();

    await page.getByRole('button', { name: 'Xuất .md', exact: true }).click();
    await openHandoffAfterGenerate(page);
    await page.getByRole('button', { name: 'Raw .md' }).click();
    const preText = await page.locator('pre').textContent();
    expect(preText).toContain('<strict_handshake>');

    await context.setOffline(false);
    expect(errors.pageErrors).toEqual([]);
  });

  test('Desktop 3D <-> 2D toggle stress check stays error-free across 4 cycles', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await dismissOnboarding(page);

    for (let i = 0; i < 4; i++) {
      await page.getByRole('button', { name: '2D', exact: true }).click();
      await page.waitForTimeout(150);
      await page.getByRole('button', { name: '3D', exact: true }).click();
      await page.waitForTimeout(250);
    }

    expect(errors.pageErrors).toEqual([]);
    expect(errors.consoleErrors).toEqual([]);
  });
});
