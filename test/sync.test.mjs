import { FONTS } from '../src/kit.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, format, collapse, contains, isPublic } from '../src/ip.mjs';
import { connect } from '../src/azion.mjs';
import { readFile } from 'node:fs/promises';
import { LANGS, text } from '../src/i18n.mjs';
import { PAGE, APP_JS } from '../src/ui.mjs';
import { resolve, collect, catalog, SOURCES } from '../src/sources.mjs';
import { createDemo } from '../src/demo.mjs';
import { handleRequest } from '../src/handler.mjs';

const V6 = 'demo-token-v6-demo-token';
const f = (x) => format(parse(x));
test('normaliza IPv4 e IPv6', () => {
  assert.equal(f('66.249.64.5/27'), '66.249.64.0/27'); assert.equal(f('8.8.8.8'), '8.8.8.8/32');
  assert.equal(f('2001:4860:4801:0010::/64'), '2001:4860:4801:10::/64'); assert.equal(f('::1'), '::1/128'); assert.equal(f('1:0:0:2:0:0:0:3'), '1:0:0:2::3/128');
  for (const x of ['256.1.1.1', '1.2.3', '1.2.3.4/33', '1::2::3', '1:2:3', 'abc', '', '1.2.3.4/']) assert.equal(parse(x), null, x);
});
test('collapse cobre exatamente os mesmos endereços', () => {
  const c = (...x) => collapse(x.map(parse)).map(format);
  assert.deepEqual(c('10.0.1.0/24', '10.0.0.0/24', '10.0.0.128/25'), ['10.0.0.0/23']);
  assert.deepEqual(c('10.0.1.0/24', '10.0.2.0/24'), ['10.0.1.0/24', '10.0.2.0/24']);
  assert.deepEqual(c('10.0.0.0/24', '10.0.1.0/25', '10.0.1.128/25', '2001:db8::/33', '2001:db8:8000::/33'), ['10.0.0.0/23', '2001:db8::/32']);
  assert.deepEqual(c('0.0.0.0/1', '128.0.0.0/1'), ['0.0.0.0/0']);
  // Força bruta em 256 endereços.
  for (let r = 0; r < 200; r++) {
    const inp = Array.from({ length: 12 }, () => parse(`9.9.9.${Math.random() * 256 | 0}/${26 + (Math.random() * 7 | 0)}`)), out = collapse(inp);
    for (let i = 0; i < 256; i++) { const ip = parse(`9.9.9.${i}`); assert.equal(out.filter((x) => contains(x, ip)).length, inp.some((x) => contains(x, ip)) ? 1 : 0); }
  }
});
test('recusa faixas reservadas', () => { for (const x of ['10.1.0.0/16', '0.0.0.0/0', 'fe80::/64', '::/0']) assert.equal(isPublic(parse(x)), false, x); assert.ok(isPublic(parse('66.249.64.0/27'))); });

// Fontes falsas: 60 faixas não adjacentes por fonte.
const nets = (a, n = 60, len = 24) => Array.from({ length: n }, (_, i) => `${a}.${i * 2}.0/${len}`);
function world() {
  const src = { common: nets('66.249', 60, 27), special: nets('74.125', 60, 27), meta: nets('157.240'), byte: nets('110.249', 10) }, down = new Set();
  const demo = createDemo(async (url) => {
    const k = url.includes('common') ? 'common' : url.includes('special') ? 'special' : url.includes('toutiao') ? 'byte' : 'meta';
    if (down.has(k)) return new Response('x', { status: 503 });
    if (k === 'byte') return new Response(src.byte.map((x) => `"insert":"${x.replace('/', '\\u002F')}"`).join());
    return Response.json(k === 'meta' ? { status: 'ok', data: { prefixes: src.meta.map((prefix) => ({ prefix })) } } : { prefixes: src[k].map((ipv4Prefix) => ({ ipv4Prefix })) });
  });
  const call = async (path, body, token = 'demo-token-demo-token') => {
    const r = await handleRequest(new Request(`http://x/api/${path}`, { method: 'POST', headers: { 'Authorization': token }, body: JSON.stringify(body) }), { ...demo, pollMs: 1 });
    return { status: r.status, ...await r.json() };
  };
  return { src, down, demo, call, writes: () => demo.log.filter((l) => l.method !== 'GET'), list: (n) => demo.db.find((l) => l.name === n || l.id === n) };
}
test('resolve grupos, fontes e entradas inválidas', () => {
  assert.deepEqual(resolve(['google']).map((s) => s.id), ['google-common', 'google-special']);
  assert.deepEqual(resolve(['tiktok']).map((s) => s.id), ['bytespider']);
  assert.throws(() => resolve(['x'])); assert.throws(() => resolve([])); assert.throws(() => resolve('google'));
});
test('prévia não escreve; sync cria, e repetir é noop', async () => {
  const w = world(), b = { bots: ['google', 'tiktok'], listName: 'Good Bots' };
  const p = await w.call('plan', b); assert.equal(p.action, 'create'); assert.equal(p.counts.after, 130); assert.equal(w.writes().length, 0);
  const s = await w.call('sync', { ...b, expect: p.fingerprint }); assert.ok(s.applied); assert.ok(s.list.id);
  assert.ok(w.list('Good Bots').items.includes('110.249.0.0/24 #goodbots:bytespider'));
  const again = await w.call('sync', b); assert.equal(again.action, 'noop'); assert.equal(w.writes().length, 1);
});
test('preserva itens manuais, não duplica CIDR e troca a seleção', async () => {
  const w = world(); w.list(501).items = ['200.147.3.10 #escritorio', '66.249.0.0/27', '66.249.2.0/27 --LT2030-01-01T00:00:00Z', '8.8.4.0/24 #goodbots:meta'];
  const s = await w.call('sync', { bots: ['google-common'], listId: 501 }); assert.equal(s.status, 200);
  const it = w.list(501).items; assert.deepEqual(it.slice(0, 3), ['200.147.3.10 #escritorio', '66.249.0.0/27', '66.249.2.0/27 --LT2030-01-01T00:00:00Z']);
  assert.ok(!it.some((x) => x.startsWith('66.249.0.0/27 #'))); assert.ok(it.includes('66.249.2.0/27 #goodbots:google-common')); assert.ok(!it.some((x) => x.includes(':meta'))); assert.equal(s.counts.removed, 1);
});
test('fonte fora do ar mantém os itens dela e atualiza as outras', async () => {
  const w = world(), b = { bots: ['google-common', 'meta'], listName: 'L' }; await w.call('sync', b);
  w.down.add('meta'); w.src.common.push('66.249.200.0/27');
  const s = await w.call('sync', b); assert.ok(s.partial && s.applied); assert.equal(s.counts.added, 1); assert.equal(s.counts.removed, 0);
  assert.equal(w.list('L').items.filter((x) => x.endsWith(':meta')).length, 60);
  w.down.add('common'); assert.equal((await w.call('sync', b)).status, 502);
});
test('retém redução grande até o force', async () => {
  const w = world(), b = { bots: ['meta'], listName: 'L' }; await w.call('sync', b); w.src.meta = nets('31.13');
  const p = await w.call('sync', b); assert.equal(p.sources[0].status, 'held'); assert.equal(p.action, 'noop');
  assert.equal((await w.call('sync', { ...b, force: true })).counts.removed, 60);
});
test('recusa prévia vencida, lista errada, token e entradas inválidas', async () => {
  const w = world(), b = { bots: ['meta'], listId: 501 }, p = await w.call('plan', b); w.list(501).items.push('9.9.9.9');
  assert.equal((await w.call('sync', { ...b, expect: p.fingerprint })).status, 409);
  for (const [x, st] of [[{ listId: 502 }, 400], [{ listId: 2 }, 400], [{ listId: 999 }, 404], [{ listId: '1/../2' }, 400], [{ listId: null }, 400], [{ bots: ['nope'] }, 400]]) assert.equal((await w.call('sync', { ...b, ...x })).status, st, JSON.stringify(x));
  assert.equal((await w.call('lists', {}, 'curto')).status, 401); assert.equal((await w.call('lists', {}, 'x'.repeat(30))).status, 401);
  assert.deepEqual((await w.call('lists', {})).lists.map((l) => l.id), [501]); assert.equal(w.writes().length, 0);
});
test('fonte com faixa perigosa, curta ou malformada vira erro', async () => {
  const s = SOURCES.filter((x) => x.id === 'google-common'), run = async (extra, n) => (await collect(s, async () => Response.json({ prefixes: [...nets('66.249', n, 27), ...extra].map((ipv4Prefix) => ({ ipv4Prefix })) })))[0].error?.pt;
  assert.equal(await run([]), undefined);
  for (const x of ['0.0.0.0/0', '10.0.0.0/24', '66.0.0.0/8', 'lixo']) assert.ok(await run([x]), x);
  assert.match(await run([], 3), /só 3/);
});
test('serve a página e os arquivos dela, sem script inline ou externo', async () => {
  const get = (p) => handleRequest(new Request(`http://x${p}`)), r = await get('/'), html = await r.text();
  const refs = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1]); assert.equal(refs.length, 4); assert.ok(refs.every((p) => /\?v=\w+$/.test(p)), refs.join());
  for (const p of refs) assert.equal((await get(p)).status, 200, p);
  assert.match(html, /A Azion não se responsabiliza/); assert.doesNotMatch(html, /<script(?! src="\/)|<style| style=/); assert.doesNotMatch(r.headers.get('content-security-policy'), /unsafe/);
  new Function(await (await get('/app.js')).text()); assert.equal((await get('/nada')).status, 404);
});
test('todo texto existe nos três idiomas', async () => {
  for (const g of catalog()) for (const s of g.sources) for (const k of ['name', 'note']) assert.ok(LANGS.every((l) => s[k][l]), s.id);
  const used = await Promise.all(['azion', 'sources', 'sync', 'handler'].map((f) => readFile(new URL(`../src/${f}.mjs`, import.meta.url), 'utf8')));
  for (const [, k] of used.join().matchAll(/(?:AppError\([^']*?|\btext\()'(\w+)'/g)) for (const l of LANGS) assert.ok(text(k)[l], k);
  // Dicionário da página: mesmas chaves nos três idiomas, e toda chave do HTML existe.
  const T = new Function(`${APP_JS.match(/const T=[\s\S]*?\n\};/)[0]}return T`)();
  for (const l of LANGS) assert.deepEqual(Object.keys(T[l]), Object.keys(T.pt), l);
  for (const [, k] of PAGE.matchAll(/data-t="(\w+)"/g)) assert.ok(T.pt[k], k);
  for (const [, k] of APP_JS.matchAll(/\bt\('(\w+)'/g)) assert.ok(k in T.pt, k);
  const w = world(); w.down.add('meta'); const e = (await w.call('plan', { bots: ['meta'], listName: 'L' })).error;
  assert.match(e.en, /^No source answered\. Meta network.*HTTP 503/); assert.match(e.es, /^Ninguna fuente/);
});
test('identifica a conta e a versão da API do token', async () => {
  const w = world(), v4 = (await w.call('lists', {})).account, v6 = (await w.call('lists', {}, V6)).account;
  assert.deepEqual(v4, { clientId: '1234x', name: 'Conta demo v4', version: 'v4', detected: true }); assert.deepEqual([v6.version, v6.detected, v6.clientId], ['v6', true, '6789y']);
  const st = async (a, b) => { const c = await connect('t', async (u) => new Response('{}', { status: u.includes('/iam/') ? 403 : u.includes('/v6/') ? b : a })); return [c.account.version, c.account.detected, c.account.clientId]; };
  assert.deepEqual(await st(403, 403), ['v4', false, null]); assert.deepEqual(await st(200, 200), ['v4', false, null]); assert.deepEqual(await st(200, 500), ['v4', true, null]); assert.deepEqual(await st(500, 200), ['v6', true, null]);
  await assert.rejects(st(401, 401), { status: 401 });
});
test('v6: grava versão nova, compila e não toca em rascunho aberto', async () => {
  const w = world(), b = { bots: ['meta'], listName: 'L6' }, s = await w.call('sync', b, V6);
  assert.equal(s.status, 200, JSON.stringify(s)); assert.equal(s.list.versionState, 'ready'); assert.ok(s.list.versionId);
  assert.equal((await w.call('sync', b, V6)).action, 'noop'); w.src.meta.push('31.13.24.0/24');
  const u = await w.call('sync', b, V6); assert.equal(u.counts.added, 1); assert.notEqual(u.list.versionId, s.list.versionId);
  assert.ok(w.demo.log.filter((l) => l.method !== 'GET').every((l) => l.path.startsWith('/v6/')));
  const l = w.list('L6'); l.version_state = 'draft'; const n = w.writes().length;
  assert.equal((await w.call('plan', b, V6)).status, 409); assert.equal((await w.call('sync', b, V6)).status, 409); assert.equal(w.writes().length, n);
  l.version_state = 'ready'; w.src.meta.push('31.13.30.0/24'); w.demo.failBuild = true;
  const f = await w.call('sync', b, V6); assert.equal(f.status, 502); assert.match(f.error.pt, /build da versão/);
});
test('token: formato, recusa da Azion e demo têm mensagens diferentes', async () => {
  const run = async (token, opt) => { const r = await handleRequest(new Request('http://x/api/lists', { method: 'POST', headers: { 'Authorization': token } }), opt); return [r.status, (await r.json()).error?.pt]; };
  const seen = [], up = { fetchImpl: async (u, i) => { seen.push(i.headers.Authorization); return new Response('{}', { status: 401 }); } };
  assert.match((await run('com espaco no meio', up))[1], /sem espaços/); assert.equal(seen.length, 0);
  for (const t of ['azion+abc/def=~123', 'Token azion+abc/def=~123', '  azion+abc/def=~123 ']) assert.match((await run(t, up))[1], /recusou este token/);
  assert.ok(seen.every((a) => a === 'Token azion+abc/def=~123')); assert.match((await run('azionabcdef123', createDemo()))[1], /modo demo/);
});
test('IPs por fonte exigem token, e toda fonte tem documentação oficial', async () => {
  const w = world(), get = (source, token) => w.call('ranges', { source }, token);
  const b = await get('bytespider'); assert.equal(b.status, 200); assert.equal(b.published, 10); assert.equal(b.ipv4[0], '110.249.0.0/24'); assert.deepEqual(b.ipv6, []);
  assert.equal((await get('bytespider', 'x'.repeat(30))).status, 401); assert.equal((await handleRequest(new Request('http://x/api/ranges?source=meta'), w.demo)).status, 404);
  assert.equal((await get('nada')).status, 400); w.down.add('meta'); assert.equal((await get('meta')).status, 502);
  for (const s of SOURCES) { assert.ok(s.refs.some((r) => r.kind === 'docs'), s.id); for (const r of s.refs) assert.match(r.url, /^https:/); }
});
test('menor privilégio: fontes amplas de fora, crescimento retido, outro site recusado', async () => {
  for (const id of ['google-user-content', 'tiktok-network']) assert.throws(() => resolve([id]));
  const w = world(), b = { bots: ['meta'], listName: 'L' }; await w.call('sync', b);
  w.src.meta.push('31.0.0.0/16'); const p = await w.call('sync', b);
  assert.equal(p.sources[0].status, 'held'); assert.match(p.sources[0].message.pt, /426% a mais de endereços IPv4/); assert.equal(p.action, 'noop');
  assert.ok((await w.call('sync', { ...b, force: true })).applied);
  // Fontes que se sobrepõem não podem ficar retidas para sempre.
  w.src.special = [...w.src.common]; const g = { bots: ['google'], listName: 'G' }; await w.call('sync', g); assert.equal((await w.call('plan', g)).action, 'noop'); assert.ok(!(await w.call('plan', g)).partial);
  const cross = await handleRequest(new Request('http://x/api/lists', { method: 'POST', headers: { 'Authorization': 'demo-token-demo-token', 'Sec-Fetch-Site': 'cross-site' } }), w.demo); assert.equal(cross.status, 403);
  const page = await handleRequest(new Request('http://x/')), csp = page.headers.get('content-security-policy'); assert.doesNotMatch(csp, /https?:/);
  assert.notEqual(FONTS.sora, FONTS.jetbrains);
  for (const f of ['/sora.woff2', '/jetbrains.woff2']) assert.equal(new TextDecoder().decode((await (await handleRequest(new Request(`http://x${f}`))).arrayBuffer()).slice(0, 4)), 'wOF2');
});
test('identifica a versão com token que só lê Network Lists', async () => {
  const c = await connect('t', async (u) => new Response('{}', { status: u.includes('/iam/') || u.includes('applications') ? 403 : u.includes('/v6/') ? 200 : 400 }));
  assert.deepEqual([c.account.version, c.account.detected], ['v6', true]);
});
test('Merchant Center junta as duas listas oficiais, sem repetir', async () => {
  assert.deepEqual(resolve(['google', 'google-merchant']).map((s) => s.id), ['google-merchant']);
  assert.deepEqual(resolve(['google-merchant', 'google-fetchers']).map((s) => s.id), ['google-merchant', 'google-fetchers']);
  const w = world(); await w.call('sync', { bots: ['google'], listName: 'M' }); const before = w.list('M').items.length;
  const s = await w.call('sync', { bots: ['google-merchant'], listName: 'M' }); assert.equal(s.status, 200);
  assert.deepEqual([before, s.counts.after, s.counts.added, s.counts.removed], [120, 120, 0, 0]); assert.ok(w.list('M').items.every((x) => x.endsWith('#goodbots:google-merchant')));
  w.down.add('special'); const p = await w.call('plan', { bots: ['google-merchant'], listName: 'M' }); assert.equal(p.status, 502); assert.equal(w.list('M').items.length, 120);
});
test('rate limit: sugere por grupo e só isenta IP da lista com User-Agent do bot', async () => {
  const w = world(), b = { bots: ['google-merchant', 'bytespider'], listName: 'R' };
  const p = await w.call('plan', b); assert.deepEqual(p.rateLimit.limits.map((l) => [l.id, l.rate, l.burst]), [['google', 20, 40], ['tiktok', 2, 5]]); assert.equal(p.rateLimit.rules, null);
  const s = await w.call('sync', b), { rules, exception } = s.rateLimit; assert.equal(rules.length, 2);
  for (const r of rules) { assert.strictEqual(r.criteria[0][0].argument, Number(s.list.id)); assert.deepEqual(r.criteria[0].map((c) => c.conditional), ['if', 'and']); }
  assert.deepEqual(exception.map((c) => [c.operator, c.conditional]), [['is_not_in_list', 'if'], ['does_not_match', 'or']]); assert.equal(exception[1].argument, 'Google|Bytespider');
  const { limitOf } = await import('../src/ratelimit.mjs'), { GROUPS } = await import('../src/sources.mjs'); for (const g of GROUPS) assert.ok(limitOf(g.id), g.id);
});
test('token vai no Authorization, com ou sem prefixo colado, e nunca em X-Azion-*', async () => {
  const w = world(), go = async (h) => (await handleRequest(new Request('http://x/api/lists', { method: 'POST', headers: h }), w.demo)).status;
  for (const p of ['Token ', 'Token Token ', 'Token Bearer ']) assert.equal(await go({ Authorization: `${p}demo-token-demo-token` }), 200, p);
  assert.equal(await go({ 'X-Azion-Token': 'demo-token-demo-token' }), 401);
  const { APP_JS } = await import('../src/ui.mjs'); assert.doesNotMatch(APP_JS, /X-Azion-/);
});
