import { expect, test } from '@playwright/test';
import ExcelJS from 'exceljs';

const assessment = '/x1-academic/assess-simulate';

test('ISO 22301 practitioner records persist, calculate a recovery warning and export to Excel', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto(`${assessment}?standard=iso-22301&view=workpapers`);
  await page.getByRole('button',{name:'Add workpaper'}).click();
  await page.getByLabel('Critical process or service').fill('Illustrative priority dispatch');
  await page.getByLabel('MTPD (hours)',{exact:true}).fill('4');
  await page.getByLabel('RTO (hours)',{exact:true}).fill('6');
  await expect(page.getByText('Recovery time exceeds the maximum tolerable disruption.',{exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Save workpaper'}).click();
  await page.reload();
  await expect(page.getByRole('button',{name:'Edit Illustrative priority dispatch'})).toBeVisible();
  await page.getByLabel('Edit Illustrative priority dispatch').click();
  await page.getByLabel('RTO (hours)',{exact:true}).fill('2');
  await page.getByRole('button',{name:'Save workpaper'}).click();
  await expect(page.getByText('Recovery time exceeds the maximum tolerable disruption.',{exact:false})).toHaveCount(0);
  await page.getByText('Crisis management exercise',{exact:true}).click();
  await page.getByRole('button',{name:/Activate the alternate site and reconcile/}).click();
  await expect(page.getByText(/Record the RPO exception/)).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:/Download Assessment.*Excel/}).click();
  const file = await download;
  const path = await file.path();
  expect(path).toBeTruthy();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path!);
  const sheet = workbook.getWorksheet('Practitioner Workpapers')!;
  expect(sheet.getColumn(5).values).toContain('Illustrative priority dispatch');
  expect(sheet.getColumn(5).values).toContain('2');
});

test('SOC 2 optional categories update the profile and persist across reload', async ({page}) => {
  await page.goto(`${assessment}?standard=soc-2&view=workpapers`);
  await page.getByRole('checkbox',{name:'Availability',exact:true}).check();
  await page.reload();
  await expect(page.getByRole('checkbox',{name:'Availability',exact:true})).toBeChecked();
  await page.getByRole('link',{name:'Control assessment',exact:true}).last().click();
  await expect(page.getByText(/36 controls/)).toBeVisible();
  await page.goto('/x1-academic/explore?standard=soc-2&view=learn');
  await expect(page.getByRole('heading',{name:'SOC 2 Trust Services Criteria and Description Criteria',exact:true})).toBeVisible();
});

test('ITGC population assessment validates the selection count and saves workpaper evidence', async ({page}) => {
  await page.goto(`${assessment}?standard=itgc&view=workpapers`);
  await page.getByLabel('Workpaper type').selectOption('population');
  await page.getByRole('button',{name:'Add workpaper'}).click();
  await page.getByLabel('Control and population source').fill('AP payment job change approvals');
  await page.getByLabel('Population count',{exact:true}).fill('7');
  await page.getByLabel('Selected sample count',{exact:true}).fill('8');
  await expect(page.getByRole('status').filter({hasText:'exceed the recorded population'})).toBeVisible();
  await page.getByLabel('Selected sample count',{exact:true}).fill('3');
  await page.getByLabel('Evidence reference',{exact:false}).fill('Illustrative workpaper WP-101');
  await page.getByRole('button',{name:'Save workpaper'}).click();
  await page.getByText('View fields',{exact:true}).click();
  await expect(page.getByText('Illustrative workpaper WP-101')).toBeVisible();
});
