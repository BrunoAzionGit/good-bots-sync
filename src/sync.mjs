// Calcula e aplica a diferença entre as fontes e a Network List.
// Cada item criado aqui leva o comentário "#goodbots:<fonte>". Só itens com essa marca são alterados ou removidos.
import { AppError, LANGS, text } from './i18n.mjs';
import { maintained } from './azion.mjs';
import { rateLimit } from './ratelimit.mjs';
import { parse, format, contains, uncovered } from './ip.mjs';
import { GROUPS, resolve, collect } from './sources.mjs';

const TAG = /#goodbots:([a-z0-9-]+)\s*$/, MAX_ITEMS = 20_000, MAX_LOSS = 0.5, MAX_GROWTH = 25n; // % de endereços novos por família
const address = (item) => item.split(/\s/)[0];
const sample = (a) => a.slice(0, 200);

async function target(az, { listId, listName }) {
  if (listId != null && listId !== '') {
    if (!/^\d{1,18}$/.test(String(listId))) throw new AppError(400, 'badListId');
    const l = await az.get(listId);
    return check(l);
  }
  const name = String(listName ?? '').trim();
  if (!name || name.length > 250) throw new AppError(400, 'noList');
  const same = (await az.lists()).filter((l) => l.name === name);
  if (same.length > 1) throw new AppError(409, 'sameName', { n: same.length, name });
  return same.length ? check(await az.get(same[0].id)) : { id: null, name, items: [] };
}
function check(l) {
  if (l.type !== 'ip_cidr') throw new AppError(400, 'wrongType', l);
  if (maintained(l)) throw new AppError(400, 'azionList', l);
  // v6: PATCH cairia dentro de um rascunho aberto por outra pessoa.
  if (l.version_state && l.version_state !== 'ready') throw new AppError(409, 'notReady', { name: l.name, state: l.version_state });
  return l;
}

export async function build(az, input, fetchImpl) {
  const sources = resolve(input.bots);
  const [list, fetched] = await Promise.all([target(az, input), collect(sources, fetchImpl)]);
  if (fetched.every((f) => f.error)) throw new AppError(502, 'allFailed', { detail: Object.fromEntries(LANGS.map((l) => [l, fetched.map((f) => `${f.name[l]}: ${f.error[l]}`).join('; ')])) });

  const manual = [], old = new Map();
  for (const item of list.items) {
    const id = TAG.exec(item)?.[1];
    if (!id) manual.push(item); else old.set(id, [...(old.get(id) ?? []), item]);
  }
  // Um item manual sem vencimento já cobre o mesmo CIDR: não duplica.
  const taken = new Set(manual.filter((i) => !/\s--LT/.test(i)).map((i) => parse(address(i))).filter(Boolean).map(format));
  const covered = list.items.filter((i) => !/\s--LT/.test(i)).map((i) => parse(address(i))).filter(Boolean);
  const managed = [], report = [];
  for (const f of fetched) {
    const before = old.get(f.id) ?? [];
    let status = 'ok', message;
    if (f.error) { status = 'error'; message = text(before.length ? 'failedKept' : 'failedNone', { error: f.error }); }
    else if (before.length && !input.force) {
      const lost = before.map((i) => parse(address(i))).filter((c) => !c || !f.cidrs.some((n) => contains(n, c))).length;
      if (lost / before.length > MAX_LOSS) { status = 'held'; message = text('held', { lost, total: before.length }); }
      // Numa allowlist, crescer é o lado perigoso: uma fonte comprometida ou um anúncio BGP indevido liberaria tráfego.
      const mine = before.map((i) => parse(address(i))).filter(Boolean);
      for (const v of [4, 6]) {
        const of = (l) => l.filter((c) => c.v === v), more = uncovered(of(f.cidrs), of(covered)), base = uncovered(of(mine), []);
        if (more * 100n > base * MAX_GROWTH) { status = 'held'; message = text('grew', { family: `IPv${v}`, pct: base ? `${more * 100n / base}%` : '∞' }); }
      }
    }
    const items = status === 'ok' ? f.cidrs.map((c) => `${format(c)} #goodbots:${f.id}`) : before;
    for (const item of items) { const a = address(item); if (!taken.has(a)) { taken.add(a); managed.push(item); } }
    report.push({ id: f.id, name: f.name, status, message, published: f.published, items: items.length, ipv4: f.cidrs.filter((c) => c.v === 4).length, ipv6: f.cidrs.filter((c) => c.v === 6).length });
  }
  const items = [...manual, ...managed];
  if (!items.length) throw new AppError(502, 'empty');
  if (items.length > MAX_ITEMS) throw new AppError(400, 'tooMany', { n: items.length, max: MAX_ITEMS });

  const was = [...old.values()].flat(), a = new Set(was.map(address)), b = new Set(managed.map(address));
  const added = [...b].filter((x) => !a.has(x)), removed = [...a].filter((x) => !b.has(x));
  const wasSet = new Set(was), changed = was.length !== managed.length || managed.some((i) => !wasSet.has(i));
  const fingerprint = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([list.id, list.name, items]))))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const groups = GROUPS.filter((g) => g.sources.some((x) => report.some((r) => r.id === x.id)));
  const plan = { account: az.account, rateLimit: rateLimit(groups, list.id), list: { id: list.id, name: list.name }, action: list.id == null ? 'create' : changed ? 'update' : 'noop', partial: report.some((r) => r.status !== 'ok'), sources: report,
    counts: { before: list.items.length, after: items.length, manual: manual.length, added: added.length, removed: removed.length }, added: sample(added), removed: sample(removed), fingerprint };
  return { plan, items, managed };
}

export const plan = async (az, input, fetchImpl) => (await build(az, input, fetchImpl)).plan;

export async function sync(az, input, fetchImpl) {
  const { plan: p, items, managed } = await build(az, input, fetchImpl);
  if (input.expect && input.expect !== p.fingerprint) throw new AppError(409, 'stale');
  if (p.action === 'noop') return { ...p, applied: false };
  const saved = p.action === 'create' ? await az.create(p.list.name, items) : await az.setItems(p.list.id, items);
  const stored = new Set(saved.items);
  const missing = managed.filter((i) => !stored.has(i)).length;
  if (missing) throw new AppError(502, 'notStored', { id: saved.id, n: missing });
  return { ...p, rateLimit: rateLimit(p.rateLimit.limits, saved.id), list: { id: saved.id, name: saved.name, versionId: saved.version_id, versionState: saved.version_state }, applied: true };
}
