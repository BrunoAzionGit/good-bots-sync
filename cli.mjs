#!/usr/bin/env node
// Uso: node cli.mjs --bots google,meta,tiktok --list "Good Bots" [--apply] [--force] | --list-id 123
// Sem AZION_TOKEN, ou com --print, só imprime os CIDRs coletados. Sem --apply, só mostra a prévia.
import { parseArgs } from 'node:util';
import { connect } from './src/azion.mjs';
import { format } from './src/ip.mjs';
import { GROUPS, resolve, collect } from './src/sources.mjs';
import { plan, sync } from './src/sync.mjs';

try {
  const { values: o } = parseArgs({ options: { bots: { type: 'string' }, list: { type: 'string' }, 'list-id': { type: 'string' }, apply: { type: 'boolean' }, force: { type: 'boolean' }, print: { type: 'boolean' }, help: { type: 'boolean' } } });
  const token = process.env.AZION_TOKEN?.trim();
  if (o.help || !o.bots) {
    console.log('node cli.mjs --bots <grupos ou fontes> (--list <nome> | --list-id <id>) [--apply] [--force] [--print]\n');
    for (const g of GROUPS) { console.log(`${g.id} (${g.name})`); for (const s of g.sources) console.log(`  ${s.id.padEnd(20)} ${s.on ? 'padrão' : 'opcional'}  ${s.name.pt}`); }
    process.exit(o.help ? 0 : 2);
  }
  const bots = o.bots.split(',').map((x) => x.trim()).filter(Boolean);
  if (o.print || (!token && !o.apply)) {
    const r = await collect(resolve(bots));
    for (const s of r) { console.error(`${s.name.pt}: ${s.error?.pt ?? `${s.published} publicadas, ${s.cidrs.length} após agrupar`}`); for (const c of s.cidrs) console.log(format(c)); }
    process.exitCode = r.some((s) => s.error) ? 1 : 0;
  } else {
    if (!token) throw new Error('Defina AZION_TOKEN para aplicar');
    const az = await connect(token), c = az.account;
    console.log(`Client ID ${c.clientId ?? 'não identificado'}${c.name ? ` (${c.name})` : ''}, API ${c.version}${c.detected ? '' : ' (presumida)'}`);
    const p = await (o.apply ? sync : plan)(az, { bots, listId: o['list-id'], listName: o.list, force: o.force });
    for (const s of p.sources) console.log(`${s.status.padEnd(5)} ${s.name.pt}: ${s.items} itens${s.message ? ` (${s.message.pt})` : ''}`);
    console.log(`${o.apply ? (p.applied ? 'Aplicado' : 'Sem mudanças') : `Prévia (${p.action})`}: "${p.list.name}"${p.list.id ? ` #${p.list.id}` : ''}, ${p.counts.before} -> ${p.counts.after} itens, +${p.counts.added} -${p.counts.removed}, ${p.counts.manual} manuais preservados`);
    if (p.applied && c.version === 'v6') console.log(`Versão ${p.list.versionId} (${p.list.versionState}). Ela só chega ao tráfego num Release com essa versão.`);
    if (p.partial) process.exitCode = 1; // o agendador precisa acusar a fonte que falhou
  }
} catch (e) { console.error(`Erro: ${e.message}`); process.exitCode = 1; }
