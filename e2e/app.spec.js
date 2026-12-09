import { test, expect } from '@playwright/test';

test('grid loads and search filters by name or id', async ({ page }) => {
  await page.goto('./');
  const cards = page.locator('.grid .card');
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThan(150);

  const search = page.getByRole('searchbox', { name: 'Search champions' });
  await search.fill('monkey');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveText('Wukong');

  await search.fill('zzzz');
  await expect(page.getByText('No champions match "zzzz".')).toBeVisible();
});

test('role filter narrows the grid', async ({ page }) => {
  await page.goto('./');
  const cards = page.locator('.grid .card');
  await expect(cards.first()).toBeVisible();
  const all = await cards.count();
  await page.getByRole('button', { name: 'Support' }).click();
  await expect(page.getByRole('button', { name: 'Support' })).toHaveAttribute('aria-pressed', 'true');
  expect(await cards.count()).toBeLessThan(all);
});

test('champion page opens, switches skin, and back returns to grid', async ({ page }) => {
  await page.goto('./');
  await page.locator('.grid .card', { hasText: 'Ahri' }).click();
  await expect(page).toHaveURL(/#\/champion\/Ahri$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Ahri' })).toBeVisible();
  await expect(page.locator('.abilities li')).toHaveCount(5);
  await expect(page).toHaveTitle('Ahri - League Lore');

  const splash = page.getByAltText('Ahri splash art');
  const before = await splash.getAttribute('src');
  await page.locator('.skins button').nth(1).click();
  await expect(splash).not.toHaveAttribute('src', before);

  await page.goBack();
  await expect(page.locator('.grid .card').first()).toBeVisible();
});

test('deep link and unknown champion', async ({ page }) => {
  await page.goto('./#/champion/Aatrox');
  await expect(page.getByRole('heading', { level: 1, name: 'Aatrox' })).toBeVisible();
  await page.goto('./#/champion/NotAChamp');
  await expect(page.getByText('Champion "NotAChamp" not found.')).toBeVisible();
});

test('language choice changes data and persists', async ({ page }) => {
  await page.goto('./#/champion/Ahri');
  await expect(page.getByRole('heading', { level: 1, name: 'Ahri' })).toBeVisible();
  await page.getByLabel('Language').selectOption('ko_KR');
  await expect(page.getByRole('heading', { level: 1, name: '아리' })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Language')).toHaveValue('ko_KR');

  // The old site used vn_VN, which Data Dragon does not serve.
  await page.getByLabel('Language').selectOption('vi_VN');
  await expect(page.locator('.abilities li')).toHaveCount(5);
});

test('contact form sends through EmailJS', async ({ page }) => {
  let body;
  // Stub EmailJS so the test never sends a real email.
  await page.route('https://api.emailjs.com/**', async (route) => {
    body = route.request().postDataJSON();
    await route.fulfill({ status: 200, body: 'OK' });
  });
  await page.goto('./#/contact');
  await page.getByLabel('Name', { exact: true }).fill('Test User');
  await page.getByLabel('Email', { exact: true }).fill('test@example.com');
  await page.getByLabel('Your idea').fill('Add item builds');
  await page.getByRole('button', { name: 'Send your idea' }).click();
  await expect(page.getByRole('status')).toHaveText('Thanks! Your idea has been sent.');
  expect(body.template_id).toBe('leaguelore');
  expect(body.template_params).toEqual({
    from_name: 'Test User',
    from_email: 'test@example.com',
    idea_suggestions: 'Add item builds',
  });
});

test('contact form shows error when sending fails', async ({ page }) => {
  await page.route('https://api.emailjs.com/**', (route) => route.fulfill({ status: 400, body: 'Bad' }));
  await page.goto('./#/contact');
  await page.getByLabel('Name', { exact: true }).fill('Test User');
  await page.getByLabel('Email', { exact: true }).fill('test@example.com');
  await page.getByLabel('Your idea').fill('x');
  await page.getByRole('button', { name: 'Send your idea' }).click();
  await expect(page.getByRole('status')).toHaveText('Sorry, that did not send. Please try again later.');
});

test('skin switch crossfades: old splash stays under the new one until it has faded in', async ({ page }) => {
  await page.goto('./#/champion/Ahri');
  const splash = page.getByAltText('Ahri splash art');
  await expect(splash).toHaveClass(/is-loaded/);
  await expect(splash).toHaveCSS('opacity', '1');
  const first = await splash.getAttribute('src');

  // Hold the next splash back so the hand-over can be checked.
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/splash/Ahri_*.jpg', async (route) => {
    if (route.request().url() !== first) await held;
    await route.continue();
  });
  await page.locator('.skins button').nth(1).click();
  await expect(page.locator('.poster-under')).toHaveAttribute('src', first);
  await expect(splash).not.toHaveClass(/is-loaded/);

  release();
  await expect(splash).toHaveClass(/is-loaded/);
  await expect(page.locator('.poster-under')).toHaveCount(0);
  await expect(page.locator('.poster img')).toHaveCount(1);
});

test('splash is not cropped at the sides on tablet widths', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('./#/champion/Ahri');
  await expect(page.getByAltText('Ahri splash art')).toHaveClass(/is-loaded/);
  const box = await page.locator('.poster').boundingBox();
  // With object-fit: cover, the share of the art's width on screen is box width / (box height * art ratio).
  expect(box.width / (box.height * (1215 / 717))).toBeGreaterThan(0.9);
});

test('page changes run as a view transition, and back still works', async ({ page }) => {
  await page.addInitScript(() => {
    window.viewTransitions = 0;
    const start = document.startViewTransition?.bind(document);
    if (start) document.startViewTransition = (update) => (window.viewTransitions++, start(update));
  });
  await page.goto('./');
  await page.locator('.grid .card', { hasText: 'Ahri' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ahri' })).toBeVisible();
  await page.goBack();
  await expect(page.locator('.grid .card').first()).toBeVisible();
  expect(await page.evaluate(() => window.viewTransitions)).toBe(2);
});

test('page changes skip the view transition under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    window.viewTransitions = 0;
    const start = document.startViewTransition?.bind(document);
    if (start) document.startViewTransition = (update) => (window.viewTransitions++, start(update));
  });
  await page.goto('./');
  await page.locator('.nav').getByRole('link', { name: 'Contact' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Got an idea?' })).toBeVisible();
  expect(await page.evaluate(() => window.viewTransitions)).toBe(0);
});

const BUILDS = {
  patch: '16.23',
  generatedAt: '2026-12-07T04:00:00Z',
  region: 'EUW',
  queue: 'Ranked Solo/Duo, Master+',
  games: 4000,
  champions: {
    Ahri: {
      MIDDLE: {
        games: 100,
        wins: 54,
        items: [
          { id: 6655, games: 80, wins: 44 },
          { id: 3089, games: 60, wins: 33 },
          { id: 3157, games: 40, wins: 20 },
        ],
        boots: { id: 3020, games: 70, wins: 38 },
        runes: {
          primary: 8100,
          keystone: 8112,
          primaryRunes: [8126, 8137, 8135],
          secondary: 8200,
          secondaryRunes: [8237, 8210],
          games: 75,
          wins: 41,
        },
        spells: { ids: [4, 14], games: 90, wins: 49 },
      },
      UTILITY: {
        games: 30,
        wins: 12,
        items: [{ id: 3157, games: 20, wins: 8 }],
        boots: null,
        runes: { keystone: 8112, secondary: 8300, games: 30, wins: 12 },
        spells: { ids: [4, 3], games: 30, wins: 12 },
      },
    },
  },
};

async function stubBuilds(page) {
  await page.route('**/builds.json', (route) => route.fulfill({ json: BUILDS }));
}

test('builds tab shows the most played role, and role chips switch it', async ({ page }) => {
  await stubBuilds(page);
  await page.goto('./#/champion/Ahri');
  await page.getByRole('link', { name: 'Builds', exact: true }).click();
  await expect(page).toHaveURL(/#\/champion\/Ahri\/builds$/);
  await expect(page.getByRole('link', { name: 'Builds', exact: true })).toHaveAttribute('aria-current', 'page');

  const roles = page.getByRole('group', { name: 'Roles' });
  await expect(roles.getByRole('button', { name: 'Mid' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('100 games')).toBeVisible();
  await expect(page.getByText("Rabadon's Deathcap")).toBeVisible();
  await expect(page.getByRole('img', { name: 'Electrocute (picked)' })).toBeVisible();
  await expect(page.getByText('Flash')).toBeVisible();

  await roles.getByRole('button', { name: 'Support' }).click();
  await expect(page.getByText('30 games')).toBeVisible();
  await expect(page.getByText("Rabadon's Deathcap")).toHaveCount(0);

  await page.goBack();
  await expect(page.getByRole('heading', { level: 2, name: 'Lore' })).toBeVisible();
});

test('builds tab shows both rune trees like the in-game page, with the picks lit', async ({ page }) => {
  await stubBuilds(page);
  await page.goto('./#/champion/Ahri/builds');
  const runes = page.locator('.build-runes');
  await expect(runes.getByRole('heading', { name: 'Runes' })).toBeVisible();
  await expect(runes.locator('.rune-tree-name')).toHaveText(['Domination', 'Sorcery']);
  expect(await runes.locator('.is-picked img').evaluateAll((imgs) => imgs.map((img) => img.alt))).toEqual([
    'Electrocute (picked)',
    'Cheap Shot (picked)',
    'Sixth Sense (picked)',
    'Treasure Hunter (picked)',
    'Transcendence (picked)',
    'Scorch (picked)',
  ]);
  // Unpicked runes are shown too, and the secondary tree has no keystone row.
  await expect(runes.getByRole('img', { name: 'Dark Harvest', exact: true })).toBeVisible();
  await expect(runes.getByRole('img', { name: 'Celerity', exact: true })).toBeVisible();
  await expect(runes.getByRole('img', { name: 'Summon Aery', exact: true })).toHaveCount(0);
});

test('builds tab falls back to the keystone tree for older data', async ({ page }) => {
  await stubBuilds(page);
  await page.goto('./#/champion/Ahri/builds');
  await page.getByRole('group', { name: 'Roles' }).getByRole('button', { name: 'Support' }).click();
  const runes = page.locator('.build-runes');
  await expect(runes.locator('.rune-tree-name')).toHaveText(['Domination', 'Inspiration']);
  expect(await runes.locator('.is-picked img').evaluateAll((imgs) => imgs.map((img) => img.alt))).toEqual([
    'Electrocute (picked)',
  ]);
});

test('hovering or focusing an item or rune shows its description', async ({ page }) => {
  await stubBuilds(page);
  await page.goto('./#/champion/Ahri/builds');

  const deathcap = page.locator('.build-items li', { hasText: "Rabadon's Deathcap" });
  const itemTip = page.getByRole('tooltip', { name: /Magical Opus/ });
  await expect(itemTip).toBeHidden();
  await deathcap.hover();
  await expect(itemTip).toBeVisible();
  await expect(itemTip).toContainText('130 Ability Power');
  await expect(itemTip).toContainText('3500 gold');
  await expect(deathcap).toHaveAttribute('aria-describedby', await itemTip.getAttribute('id'));

  await page.mouse.move(0, 0);
  await expect(itemTip).toBeHidden();
  const electrocute = page.locator('.build-runes li').filter({ has: page.getByRole('img', { name: 'Electrocute (picked)' }) });
  await electrocute.focus();
  await expect(page.getByRole('tooltip', { name: /adaptive damage/ })).toBeVisible();
});

test('builds tab deep link shows an empty state when a champion has no data', async ({ page }) => {
  await stubBuilds(page);
  await page.goto('./#/champion/Garen/builds');
  await expect(page.getByRole('heading', { level: 1, name: 'Garen' })).toBeVisible();
  await expect(page.getByText('Not enough Master+ games for Garen on patch 16.23 yet.')).toBeVisible();
});

test('builds tab explains when the builds file has not been generated', async ({ page }) => {
  await page.route('**/builds.json', (route) => route.fulfill({ status: 404, body: 'Not found' }));
  await page.goto('./#/champion/Ahri/builds');
  await expect(page.getByText('Builds are not available yet.')).toBeVisible();
});
