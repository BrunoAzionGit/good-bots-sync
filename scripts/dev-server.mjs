// node scripts/dev-server.mjs [--demo]   (demo: token "demo-token-demo-token", a Azion é simulada, as fontes de IP são reais)
import { createServer } from 'node:http';
import { handleRequest } from '../src/handler.mjs';
import { createDemo } from '../src/demo.mjs';
const PORT = Number(process.env.PORT || 8798), demo = process.argv.includes('--demo') ? createDemo() : null;
createServer(async (req, res) => {
  const c = []; for await (const x of req) c.push(x);
  const r = await handleRequest(new Request(`http://localhost:${PORT}${req.url}`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(c) }), { fetchImpl: demo?.fetchImpl, demoTokens: demo?.demoTokens });
  console.log(req.method, req.url, r.status);
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
