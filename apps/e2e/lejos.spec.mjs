import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const SCREENS = [[360, 640], [390, 844], [820, 1180], [844, 390], [1024, 600], [1280, 640], [1440, 900], [1920, 950], [2560, 1300]];
const PLACES = ['habitaciones', 'mesa', 'afuera', 'llegar', 'reservar'];

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

const place = (page, id) => page.locator(`[data-place="${id}"]`);
const month = (page, name) => page.locator('#months').getByRole('radio', { name });
const toTheYear = (page) => page.evaluate(() => scrollTo(0, innerHeight * 0.75));
const positions = (page, selector) => page.locator(selector).evaluateAll((all) => all.map((e) => [e.getBoundingClientRect().x, e.getBoundingClientRect().y].map(Math.round)));

test('la portada dice qué es y su botón lleva a las fechas', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#intro')).toContainText('110 km de El Calafate');
  await page.locator('#intro').getByRole('link', { name: 'Elegir fechas' }).click();
  await expect(place(page, 'reservar')).toHaveClass(/\bon\b/);
});

test('el menú abre cada lugar', async ({ page }) => {
  await page.goto('./');
  for (const id of PLACES.slice(0, -1)) {
    await page.locator(`.top nav a[href="#${id}"]`).click();
    await expect(place(page, id)).toHaveClass(/\bon\b/);
  }
});

test('cambiar el mes y la hora cambia el cielo sin mover los controles', async ({ page }) => {
  await page.goto('./');
  await toTheYear(page);
  await month(page, 'enero').click();
  const before = await positions(page, '#months button, #hour');
  await page.locator('#hour').fill('24');
  await expect(page.locator('#saidBig')).toContainText('En enero, a medianoche');
  await month(page, 'junio').click();
  await expect(page.locator('#saidBig')).toContainText('En junio');
  expect(await positions(page, '#months button, #hour')).toEqual(before);
});

test('la habitación y el mes elegidos llegan a la reserva', async ({ page }) => {
  await page.goto('./');
  await toTheYear(page);
  await month(page, 'julio').click();
  await page.evaluate(() => window.lejos.goTo('habitaciones'));
  await page.locator('.faces [data-v=esquina]').click();
  await page.locator('#roomCta').click();
  await expect(page.locator('#bookRooms [data-v=esquina]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#bookMonth')).toContainText('Julio');
});

test('el pedido suma noches y personas, avisa que no se envía y no mueve los botones', async ({ page }) => {
  await page.goto('./#reservar');
  await expect(place(page, 'reservar')).toHaveClass(/\bon\b/);
  const controls = '#form button, .monthnav button';
  const [before, total] = [await positions(page, controls), await page.locator('#total').textContent()];
  await page.locator('[data-n="1"]').click();
  await expect(page.locator('#total')).not.toHaveText(total);
  await page.locator('#form .cta').click();
  await expect(page.locator('#note')).toContainText('no se mandó nada');
  expect(await positions(page, controls)).toEqual(before);
});

test('en el teléfono cada salida pasa con su foto', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.evaluate(() => {
    const { start, end } = window.lejos.PLACES.find(({ id }) => id === 'afuera');
    scrollTo(0, (start + end) / 2);
  });
  const shifts = () => page.locator('.strip').evaluateAll((all) => all.map((strip) => new DOMMatrix(getComputedStyle(strip).transform).e));
  await expect.poll(async () => (await shifts())[0]).toBeLessThan(-100);
  const all = await shifts();
  expect(all.length).toBe(3);
  expect(new Set(all).size).toBe(1);
});

test('en el teléfono el menú abre, lleva a un lugar y se cierra', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./');
  const menu = page.getByRole('button', { name: 'Menú' });
  const before = await menu.boundingBox();
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  expect(await menu.boundingBox()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
  await menu.click();
  await page.locator('.top nav a[href="#mesa"]').click();
  await expect(place(page, 'mesa')).toHaveClass(/\bon\b/);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('en la reserva no queda arriba un botón que lleve a la reserva', async ({ page }) => {
  await page.goto('./');
  const button = page.locator('.top .cta');
  await expect(button).toBeVisible();
  await button.click();
  await expect(place(page, 'reservar')).toHaveClass(/\bon\b/);
  await expect(button).toBeHidden();
});

test('la reserva dice cuántas personas entran en cada habitación', async ({ page }) => {
  await page.goto('./#reservar');
  await expect(place(page, 'reservar')).toHaveClass(/\bon\b/);
  await page.locator('#bookRooms [data-v=oeste]').click();
  await expect(page.locator('#form')).toContainText('hasta 2');
  await page.locator('#bookRooms [data-v=esquina]').click();
  await expect(page.locator('#form')).toContainText('hasta 3');
});

test('las flechas recorren los meses', async ({ page }) => {
  await page.goto('./');
  await toTheYear(page);
  await month(page, 'marzo').click();
  await page.keyboard.press('ArrowRight');
  await expect(month(page, 'abril')).toBeFocused();
  await expect(month(page, 'abril')).toHaveAttribute('aria-checked', 'true');
});

test('no hay fallas de accesibilidad', async ({ page }) => {
  await page.goto('./');
  await page.addScriptTag({ path: AXE });
  for (const id of ['inicio', ...PLACES]) {
    await page.evaluate((to) => window.lejos.goTo(to), id);
    await page.waitForTimeout(500);
    const { violations } = await page.evaluate(() => window.axe.run());
    expect(violations.map((v) => `${id} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  }
});

for (const [width, height] of SCREENS) {
  test(`entra en ${width} × ${height} y carga todo bajo /lejos/`, async ({ page }) => {
    const wrong = [];
    page.on('response', (r) => r.status() >= 400 && wrong.push(`${r.status()} ${r.url()}`));
    page.on('pageerror', (e) => wrong.push(e.message));
    await page.setViewportSize({ width, height });
    await page.goto(process.env.APP_URL ? './' : './lejos/', { waitUntil: 'networkidle' });
    for (const id of PLACES) {
      await page.evaluate((to) => window.lejos.goTo(to), id);
      await expect(place(page, id)).toHaveClass(/\bon\b/);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(wrong).toEqual([]);
  });
}
