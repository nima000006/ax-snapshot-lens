import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { fixtures } from './fixtures.ts';
import { summarizeMatches } from './model.ts';
import type { Report } from './model.ts';
import './style.css';

function App() {
  const [selected,setSelected] = useState(fixtures[1].id);
  const [report,setReport] = useState<Report|null>(null);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const request = useRef<AbortController|null>(null);
  const fixture = fixtures.find(f=>f.id===selected)!;
  useEffect(() => () => request.current?.abort(), []);
  async function run() {
    if (busy) return;
    const controller = new AbortController();
    request.current=controller;
    setBusy(true);setError('');setReport(null);
    try {
      const response=await fetch('/api/scan?fixture='+encodeURIComponent(selected),{signal:controller.signal});
      const data=await response.json();
      if (!response.ok) throw new Error(data.error);
      setReport(data as Report);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Scan failed');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  }
  function download() {
    if (!report) return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='ax-lens-'+report.fixture+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <main className="shell">
    <header className="masthead">
      <div className="brand"><span className="logo" aria-hidden="true">AX</span> <div>SNAPSHOT LENS<span>Playwright inspection lab</span></div></div>
      <span className="badge"><span aria-hidden="true">●</span> LOCAL • NO TELEMETRY</span>
    </header>
    <section className="hero"><p className="eyebrow">01 / THREE VIEWS, ONE PAGE</p><h1>What does the browser <br/>actually <em>expose?</em></h1><p>Compare rendered DOM facts, two real Playwright snapshots, and exact role locator counts. An AI diagnostic view is not an accessibility conformance report.</p></section>
    <section className="workspace" aria-label="Inspection workspace">
      <aside className="controls">
        <h2>Choose a fixture</h2><p>All examples are synthetic and local.</p>
        <div className="fixtures">
        {fixtures.map((f,i)=><button type="button" className={'fixture '+(selected===f.id?'active':'')} aria-pressed={selected===f.id} disabled={busy} key={f.id} onClick={()=>{setSelected(f.id);setReport(null);setError('')}}><span className="number">0{i+1}</span><span>{f.title}</span><span aria-hidden="true">›</span></button>)}
        </div>
      </aside>
      <div className="pane">
        <div className="panel-title"><div><p className="eyebrow">FIXTURE / {fixture.id}</p><h2>{fixture.title}</h2><p>{fixture.summary}</p></div><button className="primary" type="button" disabled={busy} onClick={run}>{busy?'Inspecting…':'Run inspection'}</button></div>
        <h3>Rendered fixture preview</h3>
        <iframe title="Local fixture preview" sandbox="" srcDoc={'<!doctype html><html lang="en"><head><style>body{font:16px system-ui;color:#17233b;padding:12px}button{padding:10px;margin:6px;border:1px solid #718096;border-radius:6px;background:#fff}h1,h2{margin:8px}table{border-collapse:collapse}caption{font-weight:bold}td,th{padding:8px;border:1px solid #999}</style></head><body>'+fixture.html+'</body></html>'}/>
        <details><summary>Fixture HTML</summary><pre>{fixture.html}</pre></details>
        <p role="status">{busy?'Running real Chromium inspection…':report?'Inspection complete.':error?'Inspection failed.':'Ready to run.'}</p>
        {error&&<p role="alert" className="error">{error}</p>}
      </div>
    </section>
    {report && <section className="results" aria-labelledby="results-heading">
      <div className="results-header"><div><p className="eyebrow">02 / OBSERVED OUTPUT</p><h2 id="results-heading">Inspection results</h2><p>Playwright {report.playwright} • Chromium {report.browser}</p></div><button className="secondary" onClick={download}>Download JSON</button></div>
      <div className="panel"><div className="panel-heading"><h3>Exact role locator results</h3><span className="pill">{report.probes.length} checks</span></div><p className="scroll-hint">Scroll the table horizontally for every column.</p><div className="table-scroll" tabIndex={0} role="region" aria-label="Role locator checks"><table><thead><tr><th scope="col">Role</th><th scope="col">Name</th><th scope="col">Matches</th><th scope="col">Interpretation</th></tr></thead><tbody>{report.probes.map((p,i)=><tr key={i}><td><code>{p.role}</code></td><td>{p.name}</td><td><strong className={p.matches===1?'good':'warning'}>{p.matches}</strong></td><td>{summarizeMatches(p.matches)}</td></tr>)}</tbody></table></div></div>
      <div className="snapshots">
        <article className="panel"><div className="panel-heading"><h3>Standard ARIA snapshot</h3><span className="pill">DEFAULT</span></div><pre data-testid="standard">{report.snapshots.standard||'(empty)'}</pre></article>
        <article className="panel"><div className="panel-heading"><h3>AI snapshot</h3><span className="pill">AI MODE</span></div><pre data-testid="ai">{report.snapshots.ai||'(empty)'}</pre></article>
      </div>
      <article className="panel"><div className="panel-heading"><h3>Rendered DOM facts</h3><span className="pill">DOM</span></div><p className="scroll-hint">Scroll the table horizontally for every column.</p><div className="table-scroll" tabIndex={0} role="region" aria-label="DOM inspection facts"><table><thead><tr><th scope="col">Element</th><th scope="col">textContent</th><th scope="col">ARIA metadata</th><th scope="col">ARIA-hidden ancestry</th><th scope="col">Rendered rect</th></tr></thead><tbody>{report.dom.map((d,i)=><tr key={i}><td><code>{d.tag}{d.id?'#'+d.id:''}</code></td><td>{d.text}</td><td>{[d.role&&'role='+d.role,d.ariaLabel&&'label='+d.ariaLabel,d.labelledBy&&'labelledby='+d.labelledBy].filter(Boolean).join('; ')||'—'}</td><td>{d.hiddenAncestor?'Yes':'No'}</td><td>{d.visuallyRendered?'Yes':'No'}</td></tr>)}</tbody></table></div><p className="note">Rendered rect and DOM text are diagnostic facts only; neither proves accessibility, clickability or assistive technology output.</p></article>
    </section>}
    <footer><span>AX SNAPSHOT LENS • EXPERIMENTAL LAB</span><span>Chromium only • No screen-reader certification</span></footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
