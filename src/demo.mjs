// Azion simulada em memória, com uma conta v4 e uma v6. As fontes de IP continuam reais.
export function createDemo(realFetch = fetch) {
  const db = [
    { id: 2, name: 'Azion IP Tor Exit Nodes', type: 'ip_cidr', last_editor: 'Azion', items: ['1.1.1.1'] },
    { id: 501, name: 'Parceiros liberados', type: 'ip_cidr', last_editor: 'demo', items: ['200.147.3.10 #escritorio', '66.249.64.0/27', '8.8.4.0/24 #goodbots:meta'] },
    { id: 502, name: 'ASNs', type: 'asn', last_editor: 'demo', items: ['64496'] },
  ];
  const db6 = [{ id: 701, name: 'Lista v6', type: 'ip_cidr', vendor: null, last_editor: 'demo', items: ['200.147.3.10 #escritorio'], version_id: 'V0', version_state: 'ready' }];
  const log = []; let seq = 0;
  const R = (s, b) => new Response(JSON.stringify(b), { status: s });
  const demo = { db: { find: (f) => db.find(f) ?? db6.find(f) }, log, failBuild: false, demoTokens: ['demo-token-demo-token', 'demo-token-v6-demo-token'] };
  demo.fetchImpl = async (url, init = {}) => {
    const u = new URL(url);
    if (u.host !== 'api.azion.com') return realFetch(url, init);
    const mine = { 'Token demo-token-demo-token': 'v4', 'Token demo-token-v6-demo-token': 'v6' }[init.headers.Authorization];
    if (!mine) return R(401, {});
    const [, version, , kind, idText, , ver, act] = u.pathname.split('/'), v6 = version === 'v6', store = v6 ? db6 : db;
    if (u.pathname.endsWith('/iam/account')) return R(200, { data: mine === 'v6' ? { client_id: '6789y', name: 'Conta demo v6' } : { client_id: '1234x', name: 'Conta demo v4' } });
    if (version !== mine) return R(400, { errors: [{ code: '10111', detail: `The Edge API ${version} feature is not available.` }] });
    if (kind === 'applications') return R(200, { results: [] });
    const id = Number(idText) || null, body = init.body && JSON.parse(init.body), l = store.find((x) => x.id === id);
    log.push({ method: init.method, path: u.pathname, id, body });
    if (id && !l) return R(404, { errors: [{ detail: 'Not found.' }] });
    if (ver) {
      if (act === 'build') { l.version_state = demo.failBuild ? 'error' : 'ready'; return R(202, { data: { version_id: ver, version_state: 'queued' } }); }
      return R(200, { data: { version_id: ver, version_state: l.version_state, last_error: l.version_state === 'error' ? 'demo' : null } });
    }
    const draft = v6 ? { version_id: `V${++seq}`, version_state: 'draft' } : {};
    if (init.method === 'POST') { const n = { id: (v6 ? 700 : 600) + store.length + 1, last_editor: 'demo', ...body, ...draft }; store.push(n); return R(201, { data: n }); }
    if (init.method === 'PATCH') { Object.assign(l, body, draft); return R(200, { data: l }); }
    return id ? R(200, { data: l }) : R(200, { total_pages: 1, results: store.map(({ items, ...x }) => x) });
  };
  return demo;
}
