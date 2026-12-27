import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import type { Browser } from 'playwright';
import type { AddressInfo } from 'node:net';
import { makeServer } from '../server/index.ts';

const server=makeServer();
let browser: Browser;
let base:string;
before(async()=>{
  await new Promise<void>(ok=>server.listen(0,'127.0.0.1',ok));
  base='http://127.0.0.1:'+(server.address() as AddressInfo).port;
  browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE}: {});
});
after(async()=>{
  await browser?.close();
  await new Promise<void>(ok=>server.close(()=>ok()));
});
test('HTTP API accepts only built-in fixture IDs and GET', async()=>{
  const bad=await fetch(base+'/api/scan?fixture=https%3A%2F%2Fexample.com');
  assert.equal(bad.status,400);
  const post=await fetch(base+'/api/scan?fixture=baseline',{method:'POST'});
  assert.equal(post.status,405);
  const foreign=await fetch(base+'/api/scan?fixture=baseline',{headers:{'Sec-Fetch-Site':'cross-site'}});
  assert.equal(foreign.status,403);
});
test('desktop UI runs live inspection, shows real snapshots and downloads JSON',async()=>{
  const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
  try {
    await page.goto(base);
    await page.getByRole('button',{name:'Run inspection'}).click();
    await page.getByRole('heading',{name:'Inspection results'}).waitFor();
    assert.match(await page.getByRole('status').innerText(),/complete/i);
    assert.doesNotMatch(await page.getByTestId('standard').innerText(),/Confirm order/);
    assert.match(await page.getByTestId('ai').innerText(),/Confirm order/);
    assert.equal(await page.getByRole('row').filter({hasText:'No exact role match'}).count(),1);
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download JSON'}).click()]);
    assert.equal(download.suggestedFilename(),'ax-lens-hidden-wrapper.json');
    const stream=await download.createReadStream();
    assert.ok(stream);
    const chunks:Buffer[]=[];
    for await(const c of stream) chunks.push(Buffer.from(c));
    const actual=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    assert.equal(actual.fixture,'hidden-wrapper');assert.deepEqual(actual.probes.map((p:{matches:number})=>p.matches),[0,1]);
    // The test screenshot is not part of the production project.
    if(process.env.AX_SCREENSHOT_DIR) await page.screenshot({path:process.env.AX_SCREENSHOT_DIR+'/desktop.png',fullPage:true});
    await page.getByRole('button',{name:/Repeated names/}).click();
    assert.equal(await page.getByRole('heading',{name:'Inspection results'}).count(),0);
    await page.getByRole('button',{name:'Run inspection'}).click();
    await page.getByRole('heading',{name:'Inspection results'}).waitFor();
    assert.equal(await page.getByRole('row').filter({hasText:'Ambiguous locator'}).count(),1);
  } finally { await page.close(); }
});
for (const width of [390,320]) {
  test('mobile '+width+'px has usable controls and no page-wide overflow after inspection',async()=>{
    const page=await browser.newPage({viewport:{width,height:844}});
    try {
      await page.goto(base);
      await page.getByRole('button',{name:/Decorative button text/}).click();
      await page.getByRole('button',{name:'Run inspection'}).click();
      await page.getByRole('heading',{name:'Inspection results'}).waitFor();
      assert.equal(await page.getByRole('row').filter({hasText:'No exact role match'}).count(),1);
      const dimensions=await page.evaluate(()=>({body:document.documentElement.scrollWidth,viewport:innerWidth}));
      assert.ok(dimensions.body <= dimensions.viewport,JSON.stringify(dimensions));
      if(process.env.AX_SCREENSHOT_DIR && width===390) await page.screenshot({path:process.env.AX_SCREENSHOT_DIR+'/mobile.png',fullPage:true});
    } finally { await page.close(); }
  });
}
