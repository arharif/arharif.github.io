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
  await page.getByRole('button',{name:/Activate the secondary region and reconcile/}).click();
  await expect(page.getByText(/four-minute clearing journal exception/)).toBeVisible();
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

const cases = [
  { id:'iso-22301', title:'ISO 22301', company:'Aster Meridian Payments', tool:'exercise', identifier:'Merchant settlement failover', metric:'Recovery level targets met', baseline:'2 of 3' },
  { id:'itgc', title:'IT General Controls', company:'Bridgewater Mutual', tool:'population', identifier:'ITGC-UD-03 · BridgeLedger / IdP', metric:'Operating test exceptions', baseline:'2 of 45' },
  { id:'soc-2', title:'SOC 2', company:'Juniper Ledger Cloud', tool:'deficiencies', identifier:'CC8.1 · One production release lacks reviewer evidence', metric:'Open corrective actions', baseline:'3' },
] as const;
for(const scenario of cases){
  test(scenario.title+' demo includes linked workpapers, calculated dashboards and editable isolated data',async({page})=>{
    await page.goto('/x1-academic?classic=1');
    await page.getByRole('link',{name:`Try Demo for ${scenario.title}`,exact:true}).click();
    await expect(page.locator('.xc-workhead')).toContainText(scenario.company);
    await expect(page.locator('.demo-status')).toBeVisible();
    const views=page.getByRole('navigation',{name:'Workspace views'});
    await views.getByRole('link',{name:'Practitioner workpapers'}).click();
    const dashboard=page.getByLabel('Workpaper dashboard');
    const metric=dashboard.locator('div').filter({has:page.getByText(scenario.metric,{exact:true})});
    await expect(metric.locator('dd')).toHaveText(scenario.baseline);
    await page.getByLabel('Workpaper type').selectOption(scenario.tool);
    await page.getByRole('button',{name:'Edit '+scenario.identifier,exact:true}).click();
    if(scenario.id==='iso-22301'){
      await page.getByLabel('Observed capacity (%)',{exact:true}).fill('91');
    } else if(scenario.id==='itgc'){
      await page.getByLabel('Selected sample count',{exact:true}).fill('13');
    } else {
      await page.getByRole('combobox',{name:'Status',exact:true}).selectOption('Verified');
    }
    await page.getByRole('button',{name:'Save workpaper',exact:true}).click();
    if(scenario.id!=='itgc')await expect(metric.locator('dd')).toHaveText(scenario.id==='soc-2'?'2':'3 of 3');
    await views.getByRole('link',{name:'Executive dashboard'}).click();
    await expect(page.getByRole('heading',{name:'Practitioner findings',exact:true})).toBeVisible();
    await page.getByRole('link',{name:'Plan & Implement',exact:true}).click();
    await expect(page.locator('.xc-ganttrow').first()).toBeVisible();
    await page.getByRole('link',{name:'Assess & Simulate',exact:true}).click();
    const waiter=page.waitForEvent('download');
    await page.getByRole('button',{name:/Download Assessment.*Excel/}).click();
    const file=await waiter;
    const workbook=new ExcelJS.Workbook();
    await workbook.xlsx.readFile((await file.path())!);
    expect(workbook.getWorksheet('Practitioner Workpapers')!.getColumn(1).values).toContain(scenario.identifier);
    expect(workbook.getWorksheet('Assessment Summary')!.getColumn(1).values).toContain(scenario.metric);
    expect(workbook.getWorksheet('Risk Register')!.rowCount).toBeGreaterThan(2);
    await page.getByRole('button',{name:'Reset Demo',exact:true}).click();
    await page.getByRole('button',{name:'Confirm replacement',exact:true}).click();
    await views.getByRole('link',{name:'Practitioner workpapers'}).click();
    await expect(metric.locator('dd')).toHaveText(scenario.baseline);
    await page.getByRole('button',{name:'Return to my assessment',exact:true}).click();
    await expect(dashboard.getByText('0',{exact:true}).first()).toBeVisible();
  });
}

test('catalogue filters are shareable and a demo preserves personal work', async ({page}) => {
  await page.goto('/x1-academic?classic=1');
  await page.getByRole('button', {name:'Practitioner workpapers'}).click();
  await expect(page.locator('.standard-card')).toHaveCount(3);
  await page.reload();
  await expect(page.getByRole('button', {name:'Practitioner workpapers'})).toHaveAttribute("aria-pressed", "true");
  await page.getByRole('searchbox', {name:'Search frameworks and standards'}).fill('22301');
  await expect(page.locator('.standard-card')).toHaveCount(1);
  await page.goto(`${assessment}?standard=iso-22301&view=workpapers`);
  await page.getByRole('button', {name:'Add workpaper'}).click();
  await page.getByLabel('Critical process or service').fill('Personal continuity record');
  await page.getByRole('button', {name:'Save workpaper'}).click();
  await page.goto('/x1-academic?classic=1');
  await page.getByRole('link', {name:'Try Demo for ISO 22301'}).click();
  await expect(page.locator('.demo-status')).toHaveText('SAMPLE DATA · Fictional demo');
  await page.goto('/x1-academic?classic=1');
  await expect(page.getByRole('region', {name:'Continue an assessment'})).toHaveCount(0);
  await page.getByRole('link', {name:'Try Demo for ISO 22301'}).click();
  await page.getByRole('button', {name:'Return to my assessment', exact:true}).click();
  await expect(page.locator('.xc-workhead')).toContainText('Personal project');
  await page.getByRole('link', {name:'Practitioner workpapers',exact:true}).last().click();
  await expect(page.getByRole('button', {name:'Edit Personal continuity record'})).toBeVisible();
});
