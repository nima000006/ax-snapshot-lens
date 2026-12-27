import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname,resolve,dirname,sep } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { fixtureById } from '../src/fixtures.ts';
import { scan } from './scan.ts';

const dist = resolve(dirname(fileURLToPath(import.meta.url)),'../dist');
const mime: Record<string,string> = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8'};

export function makeServer(): Server {
  let scanning = false;
  return createServer(async (req,res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    const json = (code:number,body:unknown) => {
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(body));
    };
    if (req.method !== 'GET') return json(405,{error:'GET only'});
    const url = new URL(req.url || '/', 'http://localhost');
    if (url.pathname === '/api/scan') {
      if (req.headers['sec-fetch-site'] === 'cross-site') return json(403,{error:'Cross-site scans are not allowed.'});
      const id=url.searchParams.get('fixture') ?? '';
      if (!fixtureById(id)) return json(400,{error:'Unknown fixture; only built-in examples are allowed.'});
      if (scanning) return json(409,{error:'A scan is running. Please retry.'});
      scanning = true;
      try { json(200,await scan(id)); }
      catch (err) { console.error(err); json(500,{error:'Unable to run Chromium. Install the Playwright browser or configure CHROMIUM_EXECUTABLE.'}); }
      finally { scanning=false; }
      return;
    }
    try {
      const path=resolve(dist,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
      if (!path.startsWith(dist+sep)) return json(404,{error:'Not found'});
      const contents=await readFile(path);
      res.writeHead(200,{'Content-Type':mime[extname(path)] ?? 'application/octet-stream'});
      res.end(contents);
    } catch { json(404,{error:'Not found. Run npm run build first.'}); }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT ?? 4173);
  makeServer().listen(port,'127.0.0.1',() => console.log('AX Snapshot Lens: http://127.0.0.1:'+port));
}
