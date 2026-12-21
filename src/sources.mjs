// Catálogo de bots e coleta das faixas. Só estas URLs são consultadas: nada vem do navegador.
import { AppError, text } from './i18n.mjs';
import { parse, format, collapse, isPublic } from './ip.mjs';

// refs: links mostrados na página. docs = documentação do dono do bot; data = de onde saem as faixas.
const google = (file, page) => { const url = `https://developers.google.com/static/crawling/ipranges/${file}.json`;
  return { url, read: readGoogle, refs: [{ kind: 'docs', url: `https://developers.google.com/crawling/docs/crawlers-fetchers/${page}` }, { kind: 'data', label: `${file}.json`, url }] }; };
const asn = (...ns) => ({ url: ns.map((n) => `https://stat.ripe.net/data/announced-prefixes/data.json?resource=AS${n}`), read: readRipe, refs: ns.map((n) => ({ kind: 'data', label: `AS${n}`, url: `https://stat.ripe.net/AS${n}` })) });

const metaNet = asn(32934);
metaNet.refs.unshift({ kind: 'docs', url: 'https://developers.facebook.com/documentation/sharing/webmasters/web-crawlers' });
const TOUTIAO = 'https://zhanzhang.toutiao.com/docs/intro/26899';

// min: menos faixas que isso na resposta significa fonte quebrada. v4/v6: prefixo mais largo aceito.
export const GROUPS = [
  { id: 'google', name: 'Google', sources: [
    { id: 'google-common', name: { pt: 'Googlebot e crawlers comuns', en: 'Googlebot and common crawlers', es: 'Googlebot y rastreadores comunes' }, on: true, official: true, note: { pt: 'Busca, Imagens, Notícias e Vídeos. Respeitam robots.txt.', en: 'Search, Images, News and Video. They respect robots.txt.', es: 'Búsqueda, Imágenes, Noticias y Videos. Respetan robots.txt.' }, min: 50, v4: 20, v6: 48, ...google('common-crawlers', 'google-common-crawlers') },
    { id: 'google-special', name: { pt: 'Crawlers especiais', en: 'Special-case crawlers', es: 'Rastreadores especiales' }, on: true, official: true, note: { pt: 'AdsBot, AdSense e outros ligados a produtos do Google.', en: 'AdsBot, AdSense and others tied to Google products.', es: 'AdsBot, AdSense y otros vinculados a productos de Google.' }, min: 50, v4: 20, v6: 48, ...google('special-crawlers', 'google-special-case-crawlers') },
    { id: 'google-fetchers', name: { pt: 'Fetchers do Google acionados por usuário', en: 'Google user-triggered fetchers', es: 'Fetchers de Google activados por usuarios' }, on: false, official: true, note: { pt: 'Ex.: Site Verifier e leitores de feed. Ignoram robots.txt.', en: 'E.g. Site Verifier and feed readers. They ignore robots.txt.', es: 'Ej.: Site Verifier y lectores de feeds. Ignoran robots.txt.' }, min: 50, v4: 20, v6: 48, ...google('user-triggered-fetchers-google', 'google-user-triggered-fetchers') },
    { id: 'google-user-content', name: { pt: 'Fetchers em projetos de usuários', en: 'Fetchers in user projects', es: 'Fetchers en proyectos de usuarios' }, on: false, official: true, note: { pt: 'Apps de terceiros hospedados no Google (gae.googleusercontent.com). Evite liberar.', en: 'Third-party apps hosted at Google (gae.googleusercontent.com). Avoid allowing them.', es: 'Apps de terceros alojadas en Google (gae.googleusercontent.com). Evite permitirlas.' }, min: 50, v4: 20, v6: 48, ...google('user-triggered-fetchers', 'google-user-triggered-fetchers') },
  ] },
  { id: 'meta', name: 'Meta', sources: [
    { id: 'meta', name: { pt: 'Rede da Meta (AS32934)', en: 'Meta network (AS32934)', es: 'Red de Meta (AS32934)' }, on: true, official: true, note: { pt: 'facebookexternalhit, meta-externalagent e demais. A Meta identifica os crawlers por este ASN, que cobre a rede inteira dela.', en: 'facebookexternalhit, meta-externalagent and others. Meta identifies its crawlers by this ASN, which covers its whole network.', es: 'facebookexternalhit, meta-externalagent y otros. Meta identifica sus rastreadores por este ASN, que cubre toda su red.' }, min: 50, v4: 14, v6: 29, ...metaNet },
  ] },
  { id: 'tiktok', name: 'TikTok / ByteDance', sources: [
    { id: 'bytespider', name: { pt: 'Bytespider', en: 'Bytespider', es: 'Bytespider' }, on: true, official: true, note: { pt: 'Faixas publicadas pela ByteDance na página do Toutiao Search.', en: 'Ranges published by ByteDance on the Toutiao Search page.', es: 'Rangos publicados por ByteDance en la página de Toutiao Search.' }, min: 5, v4: 22, v6: 48, url: TOUTIAO, read: readToutiao, refs: [{ kind: 'docs', url: TOUTIAO }] },
    { id: 'tiktok-network', name: { pt: 'Rede TikTok / ByteDance (AS396986, AS138699)', en: 'TikTok / ByteDance network (AS396986, AS138699)', es: 'Red TikTok / ByteDance (AS396986, AS138699)' }, on: false, official: false, note: { pt: 'O TikTokSpider não tem lista oficial de IPs. Esta opção libera a rede inteira da empresa, não só os bots.', en: 'TikTokSpider has no official IP list. This option covers the company\u2019s whole network, not only the bots.', es: 'TikTokSpider no tiene lista oficial de IPs. Esta opción cubre toda la red de la empresa, no solo los bots.' }, min: 50, v4: 14, v6: 29, ...asn(396986, 138699) },
  ] },
];
export const SOURCES = GROUPS.flatMap((g) => g.sources.map((s) => ({ ...s, group: g.id })));
export const catalog = () => GROUPS.map((g) => ({ id: g.id, name: g.name, sources: g.sources.map(({ id, name, on, official, note, refs }) => ({ id, name, on, official, note, refs })) }));

function readGoogle(text) { return JSON.parse(text).prefixes.map((p) => p.ipv4Prefix ?? p.ipv6Prefix); }
function readRipe(text) {
  const j = JSON.parse(text);
  if (j.status !== 'ok') throw new AppError(502, 'ripeStatus', { status: j.status });
  return j.data.prefixes.map((p) => p.prefix);
}
// A página traz o texto num JSON embutido, com a barra escapada (\u002F).
function readToutiao(text) { return [...new Set(text.replace(/\\u002F/gi, '/').match(/\b\d{1,3}(?:\.\d{1,3}){3}\/\d{1,2}\b/g) ?? [])]; }

/** Aceita grupo ("google" = fontes ligadas por padrão) ou fonte ("google-fetchers"). O grupo "meta" tem uma fonte de mesmo nome. */
export function resolve(ids) {
  if (!Array.isArray(ids) || !ids.length) throw new AppError(400, 'noBots');
  const out = new Set();
  for (const id of ids) {
    const g = GROUPS.find((x) => x.id === id), s = SOURCES.find((x) => x.id === id);
    if (!g && !s) throw new AppError(400, 'unknownBot', { id: String(id).slice(0, 40) });
    if (g) g.sources.filter((x) => x.on).forEach((x) => out.add(x.id)); else out.add(s.id);
  }
  return SOURCES.filter((s) => out.has(s.id));
}

async function load(source, fetchImpl) {
  const raw = (await Promise.all([source.url].flat().map(async (url) => {
    const r = await fetchImpl(url, { headers: { Accept: '*/*' }, signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const list = source.read(await r.text());
    if (!list.length) throw new AppError(502, 'noRanges');
    return list;
  }))).flat();
  if (raw.length < source.min) throw new AppError(502, 'fewRanges', { n: raw.length, min: source.min });
  const cidrs = raw.map((x) => {
    const c = parse(x);
    if (!c) throw new AppError(502, 'badRange', { x: String(x).slice(0, 60) });
    if (!isPublic(c) || c.len < source[`v${c.v}`]) throw new AppError(502, 'refusedRange', { x: format(c) });
    return c;
  });
  return { published: raw.length, cidrs: collapse(cidrs) };
}

/** Uma fonte com erro não derruba as outras: volta com `error`. */
export const collect = (sources, fetchImpl = fetch) => Promise.all(sources.map(async (s) => {
  try { return { id: s.id, name: s.name, ...await load(s, fetchImpl) }; }
  catch (e) { return { id: s.id, name: s.name, published: 0, cidrs: [], error: e.name === 'TimeoutError' ? text('timeout') : e.i18n ?? text('raw', { x: e.message }) }; }
}));

/** Faixas de uma fonte, como entram na Network List. São dados públicos: não precisa de token. */
export async function ranges(id, fetchImpl) {
  const s = SOURCES.find((x) => x.id === id);
  if (!s) throw new AppError(400, 'unknownBot', { id: String(id).slice(0, 40) });
  const [r] = await collect([s], fetchImpl);
  if (r.error) throw new AppError(502, 'allFailed', { detail: r.error });
  return { id, published: r.published, ipv4: r.cidrs.filter((c) => c.v === 4).map(format), ipv6: r.cidrs.filter((c) => c.v === 6).map(format), fetchedAt: new Date().toISOString() };
}
