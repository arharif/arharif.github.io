import { test, expect } from '@playwright/test';
import { missions } from '../../src/components/arcade/missionCatalogue';

for (const [id, mission] of Object.entries(missions)) {
  test(`${mission.title} completes a mission, records a score and resets`, async ({ page, browserName }) => {
    if (id === 'human-firewall') await page.setViewportSize({width:390,height:844});
    await page.goto(`/games?game=${id}`);
    const room = page.getByRole('dialog', {name:mission.title});
    await room.getByRole('button', {name:'Start game'}).click();
    const switchText = room.getByRole('button', {name:'Switch to text controls'});
    await expect(room.getByLabel('Mission telemetry')).toBeVisible();
    if (browserName === 'chromium') {
      const canvas = room.locator('canvas');
      await expect(canvas).toBeVisible();
      expect(await canvas.evaluate(element => Boolean((element as HTMLCanvasElement).getContext('webgl2')))).toBe(true);
    }
    if (await switchText.isVisible()) await switchText.click();
    await room.getByRole('button', {name:'Pause',exact:true}).click();
    await room.getByRole('button', {name:'Resume mission',exact:true}).click();
    for (const [index, station] of mission.stations.entries()) {
      await room.getByRole('button', {name:`Inspect ${station.title}`,exact:true}).click();
      await room.getByRole('button', {name:station.decisions[0].action,exact:true}).click();
      await expect(room.getByRole('status').filter({hasText:station.decisions[0].consequence})).toBeVisible();
      await room.getByRole('button', {name:index === mission.stations.length - 1 ? 'View debrief' : 'Continue mission'}).click();
    }
    await expect(room.getByRole('heading', {name:'Distinction · 100/100'})).toBeVisible();
    await room.getByRole('button', {name:'Restart'}).click();
    await expect(room.getByLabel('Mission telemetry')).toContainText(`1/${mission.stations.length}`);
    await room.getByRole('button', {name:'Exit game'}).click();
    await page.reload();
    await expect(page.getByText('Best 100/100')).toBeVisible();
  });
}

test('race advances through checkpoints, handles collisions and completes using text controls', async ({page}) => {
  await page.goto('/games?game=neon-velocity');
  await page.clock.install();
  const room = page.getByRole('dialog', {name:'Neon Velocity'});
  await room.getByRole('button', {name:'Start game'}).click();
  const switchText = room.getByRole('button', {name:'Switch to text controls'});
  await expect(room.getByLabel('Race telemetry')).toBeVisible();
  if (await switchText.isVisible()) await switchText.click();
  await page.locator('.mission-stage').focus();
  await page.keyboard.down('w');
  await page.clock.runFor(42_000);
  await page.keyboard.up('w');
  await expect(room.getByRole('heading', {name:/\/100/})).toBeVisible();
  await expect(room.getByText(/Race completed/)).toBeVisible();
  await room.getByRole('button', {name:'Restart'}).click();
  await expect(room.getByLabel('Race telemetry')).toContainText('0/6');
});

test('WebGL rejection leaves a playable mission', async ({page}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(...args: Parameters<typeof getContext>) {
      if (String(args[0]).startsWith('webgl')) return null;
      return getContext.apply(this,args);
    } as typeof getContext;
  });
  await page.goto('/games?game=cyber-defense');
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(page.getByRole('status').filter({hasText:'3D graphics are unavailable'})).toBeVisible();
  await page.getByRole('button',{name:'Inspect Alert correlation'}).click();
  await expect(page.getByText('Billing workstation 17 · High')).toBeVisible();
});

test('3D mission renders, moves with keyboard and interacts with a station', async ({page, browserName}) => {
  test.skip(browserName !== 'chromium','Chromium software WebGL is the controlled render fixture');
  await page.goto('/games?game=cyber-defense');
  await page.getByRole('button',{name:'Start game'}).click();
  const canvas = page.locator('canvas[aria-label="Security operations centre"]');
  await expect(canvas).toBeVisible();
  expect(await canvas.evaluate(element => Boolean((element as HTMLCanvasElement).getContext('webgl2')))).toBe(true);
  await canvas.focus();
  await page.keyboard.down('w');
  await page.keyboard.down('a');
  await page.waitForTimeout(850);
  await page.keyboard.up('w');
  await page.keyboard.up('a');
  await expect(page.getByRole('button',{name:'Inspect Alert correlation'})).toBeEnabled();
  await page.keyboard.press('e');
  await expect(page.getByRole('heading',{name:'Alert correlation',exact:true})).toBeVisible();
});
