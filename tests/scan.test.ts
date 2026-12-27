import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scan } from '../server/scan.ts';
import { fixtures,fixtureById } from '../src/fixtures.ts';
import { summarizeMatches } from '../src/model.ts';

test('allowlisted fixtures are unique; unknown selection is rejected before launch',async()=>{
  assert.equal(new Set(fixtures.map(f=>f.id)).size,fixtures.length);
  assert.equal(fixtureById('https://example.com'),undefined);
  await assert.rejects(scan('https://example.com'),RangeError);
});
test('locator counts are classified without an accessibility verdict',()=>{
  assert.equal(summarizeMatches(0),'No exact role match');
  assert.equal(summarizeMatches(1),'One exact role match');
  assert.equal(summarizeMatches(2),'Ambiguous locator');
});
test('visible native button has one exact role match in actual Chromium',async()=>{
  const r=await scan('baseline');
  assert.equal(r.probes[0].matches,1);
  assert.match(r.snapshots.standard,/button "Save changes"/);
  assert.match(r.snapshots.ai,/Save changes/);
  assert.equal(r.playwright,'1.66.1');
});
test('hidden wrapper keeps visible DOM text but excludes exact role',async()=>{
  const r=await scan('hidden-wrapper');
  const pay=r.dom.find(d=>d.id==='pay')!;
  assert.equal(pay.hiddenAncestor,true);
  assert.equal(pay.visuallyRendered,true);
  assert.equal(pay.text,'Confirm order');
  assert.deepEqual(r.probes.map(p=>p.matches),[0,1]);
  assert.doesNotMatch(r.snapshots.standard,/Confirm order/);
  // Observed on this pinned browser/runtime. A future Playwright may represent it differently.
  assert.match(r.snapshots.ai,/Confirm order/);
});
test('dialog carries the name from its heading',async()=>{
  const r=await scan('named-dialog');
  assert.equal(r.dom.find(d=>d.id==='dialog')?.labelledBy,'dialog-title');
  assert.deepEqual(r.probes.map(p=>p.matches),[1,1]);
  assert.match(r.snapshots.standard,/dialog "Edit profile"/);
});
test('decorative symbol remains in DOM text but not accessible button name',async()=>{
  const r=await scan('decorative-text');
  assert.equal(r.dom.find(d=>d.id==='download')?.text,'↓ Download');
  assert.deepEqual(r.probes.map(p=>p.matches),[1,0]);
  assert.match(r.snapshots.standard,/button "Download"/);
});
test('same accessible name matches two distinct controls',async()=>{
  const r=await scan('ambiguous');
  assert.equal(r.probes[0].matches,2);
  assert.equal(r.dom.filter(d=>d.tag==='button').length,2);
});
test('native table named by a visible caption matches table locator',async()=>{
  const r=await scan('named-table');
  assert.equal(r.probes[0].matches,1);
  assert.match(r.snapshots.standard,/table "Pending orders"/);
});
