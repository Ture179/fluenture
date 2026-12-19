import { expect, test, type Page } from '@playwright/test';

/**
 * Spec sections 9 and 12: lessons, practice, review and progress work without connection.
 * The app is opened once online (the service worker precaches it), then used offline.
 */

async function installOffline(page: Page) {
  // A device where the learner already logged in (the API is not part of this suite).
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'fluenture.account',
      JSON.stringify({ id: 'e2e-user', email: 'e2e@example.com' }),
    );
  });
  await page.goto('/');
  // The service worker is active once the app shell and every route chunk are precached.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // A first visit is not controlled yet (new versions wait for the learner); reload once.
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload();
  }
  await page.context().setOffline(true);
  await page.reload();
}

async function answerUntilSummary(page: Page) {
  const summary = page.getByRole('progressbar', { name: 'Respuestas correctas' });
  const check = page.getByRole('button', { name: 'Comprobar' });
  for (let step = 0; step < 20; step += 1) {
    await expect(check.or(summary)).toBeVisible();
    if (await summary.isVisible()) return;
    const typed = page.getByRole('textbox', { name: 'Tu respuesta' });
    if (await typed.isVisible()) {
      await typed.fill('x');
    } else {
      await page.getByRole('group', { name: 'Opciones' }).getByRole('button').first().click();
    }
    await check.click();
    if (step === 0) {
      // Claude needs internet: the question is copied for later instead.
      await page.getByRole('button', { name: 'Tengo una duda' }).click();
      await expect(page.getByText(/Sin conexión no podemos abrir Claude/)).toBeVisible();
    }
    await page.getByRole('button', { name: 'Continuar' }).click();
  }
  await expect(summary).toBeVisible();
}

test('studies a lesson without connection and keeps the answers', async ({ page }) => {
  await installOffline(page);

  await expect(page.getByRole('heading', { level: 1, name: 'Hola de nuevo' })).toBeVisible();
  await page.getByRole('link', { name: /Tiempos verbales/ }).click();
  await page.getByRole('link', { name: /For y since/ }).click();
  await page.getByRole('link', { name: /Cuánto hace que pasa algo/ }).click();

  // Intro pages, then practice.
  const practice = page.getByRole('link', { name: 'Practicar', exact: true });
  const next = page.getByRole('link', { name: 'Siguiente' });
  await expect(next).toBeVisible();
  for (let step = 0; step < 8 && !(await practice.isVisible()); step += 1) {
    await next.click();
    await expect(next.or(practice)).toBeVisible();
  }
  await practice.click();
  await answerUntilSummary(page);

  // The answers were saved on the device: the streak and the area progress use them.
  await page.goto('/progress');
  await expect(page.getByRole('heading', { name: '1 día seguido' })).toBeVisible();
  await expect(page.getByText(/0 sin empezar|\d+ aprendiendo/).first()).toBeVisible();

  await page.goto('/review');
  await expect(page.getByRole('heading', { level: 1, name: 'Repaso' })).toBeVisible();
});

test('opens the notes of a lesson without connection', async ({ page }) => {
  await installOffline(page);

  await page.getByRole('link', { name: 'Apuntes' }).click();
  await page.getByRole('link', { name: 'Apuntes de Cuánto hace que pasa algo' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Resumen' })).toBeVisible();
});
