import { connect } from './azion.mjs';
import { text } from './i18n.mjs';
import { catalog, ranges } from './sources.mjs';
import { plan, sync } from './sync.mjs';
import { PAGE, APP_CSS, APP_JS } from './ui.mjs';
import { KIT_CSS, KIT_JS, FONTS } from './kit.mjs';

const SEC = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY',
  'Strict-Transport-Security': 'max-age=31536000', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()' };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...SEC, 'Content-Type': 'application/json; charset=utf-8' } });
// Nada vem de fora: scripts, estilos e fontes são servidos por este app, e não há script inline.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
// ?v= muda com o conteúdo: depois de um deploy, a página nova nunca usa script ou CSS antigo do cache.
const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
const VERSION = hash(APP_CSS + APP_JS + KIT_CSS + KIT_JS + Object.values(FONTS).join());
const FILES = {
  '/': ['text/html', PAGE.replace(/(\/(?:app|kit)\.(?:css|js))"/g, `$1?v=${VERSION}"`)], '/app.css': ['text/css', APP_CSS.replaceAll('.woff2)', `.woff2?v=${VERSION})`), true], '/app.js': ['text/javascript', APP_JS, true],
  '/kit.css': ['text/css', KIT_CSS, true], '/kit.js': ['text/javascript', KIT_JS, true],
  ...Object.fromEntries(Object.entries(FONTS).map(([k, b64]) => [`/${k}.woff2`, ['font/woff2', Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), true]])),
};
const ROUTES = {
  '/api/lists': async (az) => ({ account: az.account, lists: (await az.lists()).filter((l) => l.type === 'ip_cidr'), groups: catalog() }),
  '/api/ranges': (az, b, f) => ranges(b.source, f),
  '/api/plan': plan,
  '/api/sync': sync,
};

export async function handleRequest(request, { fetchImpl = fetch, pollMs, demoTokens } = {}) {
  const { pathname } = new URL(request.url);
  if (request.method === 'GET' && Object.hasOwn(FILES, pathname)) {
    const [type, body, cache] = FILES[pathname];
    return new Response(body, { headers: { ...SEC, 'Content-Type': type.startsWith('font') ? type : `${type}; charset=utf-8`, 'Content-Security-Policy': CSP, ...(cache && { 'Cache-Control': 'max-age=300' }) } });
  }
  if (request.method === 'GET' && pathname === '/health') return json(200, { ok: true });
  const fn = Object.hasOwn(ROUTES, pathname) ? ROUTES[pathname] : null;
  if (!fn || request.method !== 'POST') return json(404, { error: text('notFound') });
  if (!['same-origin', null].includes(request.headers.get('Sec-Fetch-Site'))) return json(403, { error: text('crossSite') });
  // Authorization: um site de terceiros não consegue enviá-lo sem CORS, que esta app não concede.
  // Headers X-Azion-* não servem: a plataforma os remove antes da Function.
  const token = request.headers.get('Authorization')?.trim().replace(/^((token|bearer)\s+)+/i, '') ?? '';
  // Só o formato que cabe num header. Quem diz se o token vale é a Azion.
  if (!/^[\x21-\x7e]{8,1000}$/.test(token)) return json(401, { error: text('badToken') });
  if (demoTokens && !demoTokens.includes(token)) return json(401, { error: text('demoToken') });
  try {
    const raw = await request.text();
    if (raw.length > 10_000) return json(413, { error: text('tooLarge') });
    const body = raw ? JSON.parse(raw) : {};
    if (!body || typeof body !== 'object') return json(400, { error: text('badJson') });
    return json(200, await fn(await connect(token, fetchImpl, { pollMs }), body, fetchImpl));
  } catch (e) {
    if (e instanceof SyntaxError) return json(400, { error: text('badJson') });
    return json(e.status ?? 502, { error: e.name === 'TimeoutError' ? text('azionTimeout') : e.i18n ?? text('raw', { x: e.message }) });
  }
}
