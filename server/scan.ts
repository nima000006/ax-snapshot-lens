import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import { fixtureById } from '../src/fixtures.ts';
import type { Report, DomFact, ProbeResult } from '../src/model.ts';

const require = createRequire(import.meta.url);
const version = (require('playwright/package.json') as {version: string}).version;

export async function scan(id: string): Promise<Report> {
  const fixture = fixtureById(id);
  if (!fixture) throw new RangeError('Unknown fixture');
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {})
  });
  try {
    const page = await browser.newPage({viewport:{width:1000,height:600}});
    // Static allowlisted fixtures only. No requests to user-supplied URLs.
    await page.route('**/*', route => route.abort());
    await page.setContent('<!doctype html><html lang="en"><body>'+fixture.html+'</body></html>');
    const dom: DomFact[] = await page.locator('main :is(button,h1,h2,table,[role=dialog],caption,[aria-hidden])').evaluateAll(elements => elements.map(el => {
      const css = getComputedStyle(el);
      return {
        tag:el.tagName.toLowerCase(),id:el.id,text:el.textContent?.trim() ?? '',
        role:el.getAttribute('role'),ariaLabel:el.getAttribute('aria-label'),
        labelledBy:el.getAttribute('aria-labelledby'),
        hiddenAncestor:Boolean(el.closest('[aria-hidden=true]')),
        visuallyRendered: Boolean(el.getClientRects().length) && css.visibility !== 'hidden'
      };
    }));
    const body = page.locator('body');
    const standard = await body.ariaSnapshot();
    const ai = await body.ariaSnapshot({mode:'ai'});
    const probes: ProbeResult[] = [];
    for (const p of fixture.probes) probes.push({...p,matches:await page.getByRole(p.role,{name:p.name,exact:true}).count()});
    return {fixture:id,browser:browser.version(),playwright:version,dom,snapshots:{standard,ai},probes};
  } finally { await browser.close(); }
}
