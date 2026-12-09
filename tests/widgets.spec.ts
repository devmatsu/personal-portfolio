import { expect, test, type Page } from '@playwright/test';

// The Pomodoro readout is the only mm:ss text on the page.
const pomodoroReadout = (page: Page) => page.getByText(/^\d{2}:\d{2}$/);

test.describe('Pomodoro keyboard shortcuts', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/widgets/pomodoro');
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  });

  test('Space on a focused Reset button resets instead of toggling the timer', async ({ page }) => {
    await page.getByRole('button', { name: 'Start' }).click();
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Reset' }).focus();
    await page.keyboard.press('Space');
    await expect(pomodoroReadout(page)).toHaveText('25:00');
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  });

  test('Space on the header Search button opens search and leaves the timer idle', async ({ page }) => {
    await page.getByRole('button', { name: 'Search', exact: true }).focus();
    await page.keyboard.press('Space');
    await expect(page.locator('dialog[data-palette]')).toHaveAttribute('open', '');
    await page.waitForTimeout(400);
    await expect(page).toHaveTitle('Pomodoro · Matsu');
  });

  test('Space with nothing focused still starts and pauses the timer', async ({ page }) => {
    await page.locator('main h1').click();
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  });

  test('R and S still work after clicking a button', async ({ page }) => {
    await page.getByRole('button', { name: 'Start' }).click();
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(pomodoroReadout(page)).not.toHaveText('25:00');
    await page.keyboard.press('r');
    await expect(pomodoroReadout(page)).toHaveText('25:00');
    await page.keyboard.press('s');
    await expect(page.getByText('SHORT BREAK', { exact: true })).toBeVisible();
    await expect(pomodoroReadout(page)).toHaveText('05:00');
  });
});

test.describe('Pomodoro settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/widgets/pomodoro');
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  });

  test('a duration can be retyped without being clamped mid-edit', async ({ page }) => {
    const focus = page.getByLabel('Focus (min)');
    await focus.click();
    await focus.press('End');
    await focus.press('Backspace');
    await focus.press('Backspace');
    await expect(focus).toHaveValue('');
    await focus.pressSequentially('5');
    await expect(focus).toHaveValue('5');
    await expect(pomodoroReadout(page)).toHaveText('05:00');
    await focus.fill('0');
    await focus.press('Enter');
    await expect(focus).toHaveValue('1');
    await expect(pomodoroReadout(page)).toHaveText('01:00');
  });

  test('shortening the running session keeps the progress ring within one lap', async ({ page }) => {
    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByLabel('Focus (min)').fill('1');
    await page.getByLabel('Focus (min)').blur();
    const ring = page.getByRole('region', { name: 'Pomodoro timer' }).locator('svg circle').nth(1);
    await expect.poll(async () => Number(await ring.getAttribute('stroke-dashoffset'))).toBeGreaterThanOrEqual(0);
  });

  test('lengthening the running session leaves the progress ring where the countdown is', async ({ page }) => {
    await page.getByRole('button', { name: 'Start' }).click();
    await page.waitForTimeout(1200);
    await page.getByLabel('Focus (min)').fill('50');
    await page.getByLabel('Focus (min)').blur();
    // The running 25-minute session is still nearly full: the ring shows almost no gap.
    const ring = page.getByRole('region', { name: 'Pomodoro timer' }).locator('svg circle').nth(1);
    await expect(pomodoroReadout(page)).toHaveText(/^24:5\d$/);
    const gap = await ring.evaluate((circle) => Number(circle.getAttribute('stroke-dashoffset')) / Number(circle.getAttribute('stroke-dasharray')));
    expect(gap).toBeLessThan(0.05);
  });

  test('the session dots are announced as one image', async ({ page }) => {
    await expect(page.getByRole('img', { name: '0 of 4 focus sessions' })).toBeVisible();
  });
});

test.describe('Corrupt saved widget state', () => {
  const seed = (page: Page, key: string, value: unknown) => page.addInitScript(([k, v]) => localStorage.setItem(k, v), [key, JSON.stringify(value)] as const);

  test('Pomodoro settings without values fall back to the defaults and the timer runs', async ({ page }) => {
    await seed(page, 'v3.pomodoro.state', { settings: {} });
    await page.goto('/widgets/pomodoro');
    await expect(pomodoroReadout(page)).toHaveText('25:00');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect(pomodoroReadout(page)).toHaveText(/^24:5\d$/);
  });

  test('Pomodoro settings out of range fall back to the default for each field', async ({ page }) => {
    await seed(page, 'v3.pomodoro.state', { settings: { focus: 0, short: 91, long: 2.5, longEvery: 1e9 } });
    await page.goto('/widgets/pomodoro');
    await expect(pomodoroReadout(page)).toHaveText('25:00');
    await expect(page.getByLabel('Focus (min)')).toHaveValue('25');
    await expect(page.getByLabel('Short break (min)')).toHaveValue('5');
    await expect(page.getByLabel('Long break (min)')).toHaveValue('15');
    await expect(page.getByLabel('Long break every')).toHaveValue('4');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  });

  test('a saved Pomodoro timer or count below zero falls back to a fresh session', async ({ page }) => {
    await page.addInitScript(() => {
      const date = new Date();
      const today = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      localStorage.setItem('v3.pomodoro.state', JSON.stringify({ settings: { focus: 25, short: 5, long: 15, longEvery: 4 }, today, count: -3 }));
      localStorage.setItem('v3.pomodoro.timer', JSON.stringify({ mode: 'focus', remainingMs: -5000, totalMs: 1_500_000, endAt: null, completedFocus: -1 }));
    });
    await page.goto('/widgets/pomodoro');
    await expect(pomodoroReadout(page)).toHaveText('25:00');
    await expect(page.getByRole('img', { name: '0 of 4 focus sessions' })).toBeVisible();
    await expect(page.getByText(/^Today: /)).toHaveText('Today: 0 focus sessions completed');
  });

  test('a malformed Rubik solve is dropped and the valid one still counts', async ({ page }) => {
    await seed(page, 'v3.rubik.solves', [
      { id: 1, timeMs: 'fast', penalty: 'bogus', createdAt: 1 },
      { id: 'negative', timeMs: -500, penalty: 'none', createdAt: 3 },
      { id: 'kept', timeMs: 12_340, penalty: 'none', createdAt: 2 },
    ]);
    await page.goto('/widgets/rubik');
    await expect(page.getByText('1 solves')).toBeVisible();
    const stats = page.getByLabel('Session statistics');
    await expect(stats).toContainText('Best0:12.34');
    await expect(stats).toContainText('Mean0:12.34');
  });
});

test('widgets keep working when storage is blocked', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('Storage is blocked', 'QuotaExceededError'); }; });

  await page.goto('/widgets/pomodoro');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();

  await page.goto('/widgets/rubik');
  await page.locator('main h1').click();
  await page.keyboard.down('Space');
  await page.waitForTimeout(400);
  await page.keyboard.up('Space');
  await page.keyboard.press('a');
  await expect(page.getByText('1 solves')).toBeVisible();
});

// The winner card over the wheel (a polite live region).
const wheelResult = (page: Page) => page.getByRole('status').filter({ hasText: 'The wheel landed on' });

test('Wheel honours "Remove winner" toggled while the wheel spins', async ({ page }) => {
  await page.goto('/widgets/wheel');
  const options = page.getByRole('list', { name: 'Wheel options' }).getByRole('listitem');
  await expect(options).toHaveCount(4);
  await page.getByRole('button', { name: 'Spin' }).click();
  await page.getByLabel('Remove winner after spin').check();
  await expect(wheelResult(page)).toBeVisible({ timeout: 8000 });
  await expect(options).toHaveCount(3);
});

test('Wheel highlights no remaining option after removing the winner', async ({ page }) => {
  // All draws (winner, extra turns, spot in the slice) come from crypto.getRandomValues: 0 picks the first option, Pizza.
  await page.addInitScript(() => {
    Crypto.prototype.getRandomValues = function <T extends ArrayBufferView | null>(array: T): T {
      (array as unknown as Uint32Array)[0] = 0;
      return array;
    };
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/widgets/wheel');
  const options = page.getByRole('list', { name: 'Wheel options' }).getByRole('listitem');
  await expect(options).toHaveCount(4);
  const plainColor = await options.nth(1).evaluate((item) => getComputedStyle(item).color);
  await page.getByLabel('Remove winner after spin').check();
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(wheelResult(page)).toHaveText(/The wheel landed on\s*Pizza/);
  await expect(options).toHaveText(['Sushi×', 'Tacos×', 'Pasta×']);
  expect(await options.evaluateAll((items) => items.map((item) => getComputedStyle(item).color))).toEqual([plainColor, plainColor, plainColor]);
});

test('on a phone the winner shows over the wheel, in view right after the spin', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/widgets/wheel');
  const spin = page.getByRole('button', { name: 'Spin' });
  // A visitor scrolls just far enough to reach Spin with the wheel above it.
  await spin.scrollIntoViewIfNeeded();
  await spin.click();
  await expect(wheelResult(page)).toBeVisible();
  await expect(wheelResult(page)).toBeInViewport();
  await expect(page.getByRole('img', { name: /^Wheel with/ })).toBeInViewport({ ratio: 0.5 });
});

test('Spin keeps keyboard focus while the wheel turns and after it stops', async ({ page }) => {
  await page.goto('/widgets/wheel');
  const spin = page.getByRole('button', { name: 'Spin' });
  await spin.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  await expect(spin).toBeFocused();
  await expect(wheelResult(page)).toBeVisible({ timeout: 8000 });
  await expect(spin).toBeFocused();
});

test('a second Spin while the wheel turns is ignored', async ({ page }) => {
  await page.goto('/widgets/wheel');
  const options = page.getByRole('list', { name: 'Wheel options' }).getByRole('listitem');
  await expect(options).toHaveCount(4);
  await page.getByLabel('Remove winner after spin').check();
  const spin = page.getByRole('button', { name: 'Spin' });
  await spin.click();
  await spin.press('Enter');
  await spin.click({ force: true });
  await expect(wheelResult(page)).toBeVisible({ timeout: 8000 });
  // A second spin would have removed a second winner by now.
  await page.waitForTimeout(800);
  await expect(options).toHaveCount(3);
});

test('on a phone the page never gets wider than the screen while the wheel spins', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/widgets/wheel');
  const spin = page.getByRole('button', { name: 'Spin' });
  await spin.scrollIntoViewIfNeeded();
  // Note the widest the page gets on every frame; a spin is at least five full turns, so it passes every angle.
  await page.evaluate(() => {
    const widths = { frames: 0, widest: 0, screen: document.documentElement.clientWidth };
    (window as Window & { pageWidths?: typeof widths }).pageWidths = widths;
    const sample = () => {
      widths.frames += 1;
      widths.widest = Math.max(widths.widest, document.documentElement.scrollWidth);
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await spin.click();
  await expect(wheelResult(page)).toBeVisible({ timeout: 10_000 });
  const { frames, widest, screen } = await page.evaluate(() => (window as Window & { pageWidths?: { frames: number; widest: number; screen: number } }).pageWidths!);
  expect(frames).toBeGreaterThan(60);
  expect(widest, `widest page during the spin on a ${screen}px screen`).toBeLessThanOrEqual(screen);
});

test('the old Roulette address and saved options carry over to the Wheel', async ({ page }) => {
  // Options saved before the rename live under the Roulette key.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) { localStorage.setItem('v3.roulette.options', JSON.stringify(['Tea', 'Coffee'])); sessionStorage.setItem('seeded', '1'); }
  });
  await page.goto('/widgets/roulette');
  await expect(page).toHaveURL(/\/widgets\/wheel\/?$/);
  const options = page.getByRole('list', { name: 'Wheel options' }).getByRole('listitem');
  await expect(options).toHaveText(['Tea×', 'Coffee×']);
  // Edits are saved under the new key and survive a reload.
  await page.getByRole('button', { name: 'Remove Coffee' }).click();
  await page.reload();
  await expect(options).toHaveText(['Tea×']);
});

test('a running Pomodoro survives a reload and switching widgets', async ({ page }) => {
  await page.goto('/widgets/pomodoro');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.waitForTimeout(1200);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(pomodoroReadout(page)).not.toHaveText('25:00');

  const switcher = page.getByRole('navigation', { name: 'Switch widget' });
  await switcher.getByRole('link', { name: 'Wheel' }).click();
  await expect(page).toHaveURL(/\/widgets\/wheel/);
  await switcher.getByRole('link', { name: 'Pomodoro' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(pomodoroReadout(page)).not.toHaveText('25:00');
});

test.describe('Rubik timer keyboard shortcuts', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/widgets/rubik');
    await expect(page.getByText('Hold Space or tap to start')).toBeVisible();
  });

  test('Space on the header Search button opens search without starting a solve', async ({ page }) => {
    await page.getByRole('button', { name: 'Search', exact: true }).focus();
    await page.keyboard.down('Space');
    await page.waitForTimeout(400);
    await page.keyboard.up('Space');
    await expect(page.locator('dialog[data-palette]')).toHaveAttribute('open', '');
    await expect(page.getByText('Hold Space or tap to start')).toBeVisible();
  });

  test('holding Space starts a solve and any key stops it', async ({ page }) => {
    await page.locator('main h1').click();
    await page.keyboard.down('Space');
    await page.waitForTimeout(400);
    await page.keyboard.up('Space');
    await expect(page.getByText('Tap or press any key to stop')).toBeVisible();
    await page.keyboard.press('a');
    await expect(page.getByText('1 solves')).toBeVisible();
  });

  test('the clock button itself responds to Space for keyboard users', async ({ page }) => {
    await page.getByRole('button', { name: '0:00.00', exact: true }).focus();
    await page.keyboard.down('Space');
    await page.waitForTimeout(400);
    await page.keyboard.up('Space');
    await expect(page.getByText('Tap or press any key to stop')).toBeVisible();
  });

  test('the clock is named by the time it shows and a finished solve is announced once', async ({ page }) => {
    const clock = page.getByRole('button', { name: '0:00.00', exact: true });
    await expect(clock).toHaveAccessibleDescription(/hold to ready, release to start; tap to stop/);
    const announcer = page.getByRole('region', { name: "Rubik's cube timer" }).getByRole('status');
    await page.locator('main h1').click();
    await page.keyboard.down('Space');
    await page.waitForTimeout(400);
    await page.keyboard.up('Space');
    await expect(page.getByText('Tap or press any key to stop')).toBeVisible();
    // The running clock ticks, the announcer doesn't.
    await page.waitForTimeout(300);
    await expect(announcer).toHaveText('');
    await page.keyboard.press('a');
    const solveTime = await page.getByRole('region', { name: "Rubik's cube timer" }).getByRole('listitem').locator('strong').first().textContent();
    await expect(announcer).toHaveText(`Solve 1: ${solveTime}`);
    await expect(page.getByRole('button', { name: solveTime!, exact: true })).toBeVisible();
  });

  test('deleting the last solve resets the clock', async ({ page }) => {
    await page.locator('main h1').click();
    await page.keyboard.down('Space');
    await page.waitForTimeout(400);
    await page.keyboard.up('Space');
    await page.waitForTimeout(100);
    await page.keyboard.press('a');
    await expect(page.getByText('1 solves')).toBeVisible();
    await page.getByRole('button', { name: 'Delete solve 1' }).click();
    await expect(page.getByText('0 solves')).toBeVisible();
    await expect(page.getByRole('region', { name: "Rubik's cube timer" }).getByText(/^\d+:\d{2}\.\d{2}$/)).toHaveText('0:00.00');
  });

  test('holding Space after clicking a penalty starts the next solve without toggling it', async ({ page }) => {
    await page.locator('main h1').click();
    await page.keyboard.down('Space');
    await page.waitForTimeout(400);
    await page.keyboard.up('Space');
    await page.keyboard.press('a');
    const firstSolve = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Toggle +2 for solve 1', exact: true }) });
    await page.getByRole('button', { name: 'Toggle +2 for solve 1', exact: true }).click();
    await expect(firstSolve.locator('strong')).toHaveText(/^0:02\./);

    await page.keyboard.down('Space');
    await page.waitForTimeout(400);
    await page.keyboard.up('Space');
    await expect(page.getByText('Tap or press any key to stop')).toBeVisible();
    await page.keyboard.press('a');
    await expect(page.getByText('2 solves')).toBeVisible();
    await expect(firstSolve.locator('strong')).toHaveText(/^0:02\./);
  });

  test('a keyboard user can still toggle a penalty with Space', async ({ page }) => {
    await page.locator('main h1').click();
    await page.keyboard.down('Space');
    await page.waitForTimeout(400);
    await page.keyboard.up('Space');
    await page.keyboard.press('a');
    const plusTwo = page.getByRole('button', { name: 'Toggle +2 for solve 1', exact: true });
    await plusTwo.focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('listitem').filter({ has: plusTwo }).locator('strong')).toHaveText(/^0:02\./);
    await expect(page.getByText('Hold Space or tap to start')).toBeVisible();
    await expect(plusTwo).toBeFocused();
  });

  for (const target of ['box', 'label text'] as const) {
    test(`holding Space after clicking the inspection ${target} starts a solve without toggling it`, async ({ page }) => {
      const inspection = page.getByLabel('15 s inspection');
      await (target === 'box' ? inspection : page.getByText('15 s inspection')).click();
      await expect(inspection).toBeChecked();

      await page.keyboard.down('Space');
      await page.waitForTimeout(400);
      await page.keyboard.up('Space');
      await expect(page.getByText(/^Inspection · /)).toBeVisible();
      await expect(inspection).toBeChecked();
    });
  }

  test('a keyboard user can still toggle inspection with Space', async ({ page }) => {
    const inspection = page.getByLabel('15 s inspection');
    await inspection.focus();
    await page.keyboard.press('Space');
    await expect(inspection).toBeChecked();
    await expect(page.getByText('Hold Space or tap to start')).toBeVisible();
    await expect(inspection).toBeFocused();
  });
});

test.describe('Coin flip', () => {
  // The coin draws from crypto.getRandomValues: an even value lands Heads, an odd one Tails.
  const rigCoin = (page: Page, values: number[]) => page.addInitScript((queue) => {
    Crypto.prototype.getRandomValues = function <T extends ArrayBufferView | null>(array: T): T {
      (array as unknown as Uint32Array)[0] = queue.shift() ?? 0;
      return array;
    };
  }, values);
  const result = (page: Page) => page.getByRole('region', { name: 'Coin flip' }).locator('[aria-live]');

  test('one click flips: an even draw is Heads 1, an odd one Tails 2, and it cannot be flipped mid-air', async ({ page }) => {
    await rigCoin(page, [4, 7]);
    await page.goto('/widgets/coin');
    const flip = page.getByRole('button', { name: 'Flip', exact: true });
    await flip.click();
    await expect(flip).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Flip the coin' })).toBeDisabled();
    await expect(result(page)).toHaveText('Flipping…');
    await expect(result(page)).toHaveText('Heads 1');
    await expect(flip).toBeEnabled();
    await page.getByRole('button', { name: 'Flip the coin' }).click();
    await expect(result(page)).toHaveText('Tails 2');
  });

  test('Enter on Flip keeps keyboard focus on it while the coin is in the air and after it lands', async ({ page }) => {
    await rigCoin(page, [4]);
    await page.goto('/widgets/coin');
    const flip = page.getByRole('button', { name: 'Flip', exact: true });
    await flip.focus();
    await page.keyboard.press('Enter');
    await expect(result(page)).toHaveText('Flipping…');
    await expect(flip).toBeFocused();
    await expect(result(page)).toHaveText('Heads 1');
    await expect(flip).toBeFocused();
  });

  test('Flip pressed again while the coin is in the air does not flip it twice', async ({ page }) => {
    await rigCoin(page, [4, 7]);
    await page.goto('/widgets/coin');
    const flip = page.getByRole('button', { name: 'Flip', exact: true });
    await flip.click();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await page.getByRole('button', { name: 'Flip the coin' }).click({ force: true });
    await expect(result(page)).toHaveText('Heads 1');
    // The rigged second draw (Tails) would land a moment later if any of those started another flip.
    await page.waitForTimeout(1500);
    await expect(result(page)).toHaveText('Heads 1');
  });

  test('Space flips the coin, and reduced motion lands it without the spin', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await rigCoin(page, [1]);
    await page.goto('/widgets/coin');
    await expect(page.getByRole('button', { name: 'Flip', exact: true })).toBeVisible();
    await page.locator('main h1').click();
    await page.keyboard.press('Space');
    // The full spin takes over a second; with reduced motion the result is there well before that.
    await expect(result(page)).toHaveText('Tails 2', { timeout: 800 });
  });
});

test('widget pages link back to the index and mark the current widget', async ({ page }) => {
  for (const [slug, label] of [['rubik', 'Rubik'], ['wheel', 'Wheel'], ['pomodoro', 'Pomodoro'], ['poker', 'Poker'], ['coin', 'Coin']] as const) {
    await page.goto(`/widgets/${slug}`);
    const switcher = page.getByRole('navigation', { name: 'Switch widget' });
    await expect(switcher.locator('a[aria-current="page"]')).toHaveText(label);
    await expect(switcher.locator('a[aria-current]')).toHaveCount(1);
    await expect(page.locator('main').getByRole('link', { name: 'All widgets' })).toHaveAttribute('href', '/widgets');
  }
});

test('on phones the icon-only back link and a one-line switcher share a row without scrolling the page sideways', async ({ page }) => {
  for (const width of [402, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/widgets/coin');
    const back = page.locator('main').getByRole('link', { name: 'All widgets', exact: true });
    await expect(back).toHaveAttribute('href', '/widgets');
    const layout = await page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const nav = document.querySelector('nav[aria-label="Switch widget"]')!;
      const bar = box(nav.querySelector('ul')!);
      const backLink = box(document.querySelector('main a[href="/widgets"]')!);
      return {
        linkTops: [...nav.querySelectorAll('a')].map((a) => Math.round(box(a).top)),
        back: { width: backLink.width, height: backLink.height, centre: backLink.top + backLink.height / 2 },
        bar: { height: bar.height, centre: bar.top + bar.height / 2, right: bar.right },
        pageScrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(layout.linkTops, `one line at ${width}px`).toHaveLength(5);
    expect(new Set(layout.linkTops).size, `one line at ${width}px`).toBe(1);
    expect(Math.abs(layout.back.centre - layout.bar.centre), `same row at ${width}px`).toBeLessThanOrEqual(1);
    expect(Math.abs(layout.back.height - layout.bar.height), `same height at ${width}px`).toBeLessThanOrEqual(1);
    expect(layout.back.width, `back tap target at ${width}px`).toBeGreaterThanOrEqual(44);
    expect(layout.back.height, `back tap target at ${width}px`).toBeGreaterThanOrEqual(44);
    expect(layout.bar.right, `switcher inside the viewport at ${width}px`).toBeLessThanOrEqual(width);
    expect(layout.pageScrollWidth, `no sideways page scroll at ${width}px`).toBeLessThanOrEqual(width);
  }
});

test('the back link shows its label on desktop and on pages without the switcher', async ({ page }) => {
  const labelWidth = (name: string) => page.locator('main').getByRole('link', { name, exact: true }).getByText(name, { exact: true })
    .evaluate((el) => el.getBoundingClientRect().width);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/widgets/coin');
  expect(await labelWidth('All widgets')).toBeGreaterThan(40);

  await page.setViewportSize({ width: 402, height: 800 });
  await page.goto('/writing');
  await page.locator('main a[href^="/writing/"]').first().click();
  expect(await labelWidth('All posts')).toBeGreaterThan(40);
});
