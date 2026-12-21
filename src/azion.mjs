// Cliente da Azion. O token vem em cada chamada e nunca é gravado nem logado.
// A versão da API é da conta dona do token: a que a conta não usa recusa as rotas com HTTP 400 e código 10111.
import { AppError } from './i18n.mjs';
const HOST = 'https://api.azion.com', LISTS = '/workspace/network_lists';

/** Identifica a versão (v4 ou v6) e a conta do token, e devolve o cliente certo. */
export async function connect(token, fetchImpl = fetch, { pollMs = 1500 } = {}) {
  const raw = async (version, method, path, body) => {
    const r = await fetchImpl(`${HOST}/${version}${path}`, { method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30_000),
      headers: { Authorization: `Token ${token}`, Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }) } });
    const t = await r.text(); let json = null;
    try { json = t ? JSON.parse(t) : null; } catch { /* corpo não JSON */ }
    return { ok: r.ok, status: r.status, json, text: t };
  };
  const probe = (v, path = '/workspace/applications') => raw(v, 'GET', `${path}?page_size=1`).catch(() => ({ ok: false, status: 0 }));
  let [p4, p6, acc] = await Promise.all([probe('v4'), probe('v6'), raw('v4', 'GET', '/iam/account').catch(() => null)]);
  if (p4.status === 401 && p6.status === 401) throw new AppError(401, 'rejectedToken');
  // Token de menor privilégio pode não ler Applications: decide pela própria rota de Network Lists.
  if (!p4.ok && !p6.ok) [p4, p6] = await Promise.all([probe('v4', LISTS), probe('v6', LISTS)]);
  // Se nem assim uma delas responder, fica a v4, marcada como presumida.
  const version = p6.ok && !p4.ok ? 'v6' : 'v4', detected = p4.ok !== p6.ok;
  const a = acc?.ok ? acc.json?.data ?? acc.json : null;
  const account = { clientId: a?.client_id ?? null, name: a?.name ?? null, version, detected };

  const call = async (method, path, body) => {
    const r = await raw(version, method, LISTS + path, body), call = `${method} ${version}${LISTS}${path}`;
    if (r.status === 401 || r.status === 403) throw new AppError(r.status, 'noAccess', { status: r.status });
    if (!r.ok) throw new AppError(r.status === 404 ? 404 : 502, 'azion', { call, status: r.status, detail: r.json?.errors?.[0]?.detail ?? r.text.slice(0, 200) });
    if (!r.json) throw new AppError(502, 'azionNoJson', { call });
    return r.json.data ?? r.json;
  };
  // v6: gravar muda um rascunho, e só uma versão compilada pode entrar num Release.
  const build = async (saved) => {
    if (version !== 'v6') return saved;
    const at = `/${saved.id}/versions/${saved.version_id}`, bad = (detail) => new AppError(502, 'buildFailed', { id: saved.id, version: saved.version_id, detail });
    let v;
    try { v = await call('POST', `${at}/build`, { comment: 'good-bots-sync' }); } catch (e) { throw bad(e.i18n ?? e.message); }
    for (let i = 0; i < 6 && ['queued', 'building'].includes(v.version_state); i++) {
      if (i) await new Promise((r) => setTimeout(r, pollMs));
      try { v = await call('GET', at); } catch { break; } // o build segue na Azion: devolve o último estado conhecido
    }
    if (v.version_state === 'error') throw bad(typeof v.last_error === 'string' ? v.last_error : JSON.stringify(v.last_error ?? 'error'));
    return { ...saved, version_state: v.version_state };
  };
  return {
    account,
    // Só o que pode receber o sync: listas que não são mantidas pela Azion.
    lists: async () => {
      const all = [];
      for (let page = 1, total = 1; page <= total; page++) {
        const j = await call('GET', `?page=${page}&page_size=100`);
        all.push(...j.results); total = j.total_pages ?? 1;
      }
      return all.filter((l) => !maintained(l)).map(({ id, name, type }) => ({ id, name, type }));
    },
    get: (id) => call('GET', `/${id}`),
    create: async (name, items) => build(await call('POST', '', { name, type: 'ip_cidr', items, ...(version === 'v4' && { active: true }) })),
    setItems: async (id, items) => build(await call('PATCH', `/${id}`, { items })),
  };
}
export const maintained = (l) => l.last_editor === 'Azion' || l.vendor === 'Azion';
