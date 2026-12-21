// Baixa o Azion Community Kit v1 para src/kit.mjs. O app serve esta cópia: a página recebe um token
// e não deve executar script de outro domínio. Depois de rodar, revise o diff antes de publicar.
import { writeFile } from 'node:fs/promises';
const BASE = 'https://community.azion.app/kit/v1/azion-community';
const [css, js] = await Promise.all(['css', 'js'].map(async (x) => {
  const r = await fetch(`${BASE}.${x}`); const t = await r.text();
  if (!r.ok || !t.includes(x === 'css' ? '.azc-header' : 'window.AzionCommunity')) throw new Error(`Resposta inesperada para ${x}: ${r.status}`);
  return t;
}));
// As fontes também passam a ser servidas pelo app (licença OFL), sem chamar o Google Fonts.
const IMPORT = /@import url\('(https:\/\/fonts\.googleapis\.com\/[^']+)'\);\n?/, sheet = IMPORT.exec(css)?.[1];
if (!sheet) throw new Error('O CSS do kit mudou: não achei o @import das fontes');
const faces = (await (await fetch(sheet, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36' } })).text()).split('/* latin */').slice(1);
const fonts = {};
for (const [key, family] of [['sora', 'Sora'], ['jetbrains', 'JetBrains Mono']]) {
  const url = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/.exec(faces.find((f) => /font-family: '([^']+)'/.exec(f)?.[1] === family))?.[1];
  const b = Buffer.from(await (await fetch(url)).arrayBuffer());
  if (b.toString('latin1', 0, 4) !== 'wOF2') throw new Error(`Fonte inesperada: ${family}`);
  if (Object.values(fonts).includes(b.toString('base64'))) throw new Error(`Fonte repetida: ${family}`);
  fonts[key] = b.toString('base64');
}
const lines = (t) => `[\n${t.split('\n').map((l) => `  ${JSON.stringify(l)},`).join('\n')}\n].join('\\n')`;
await writeFile(new URL('../src/kit.mjs', import.meta.url), `// Gerado por scripts/update-kit.mjs a partir de ${BASE}.{css,js}. Não edite.\nexport const KIT_CSS = ${lines(css.replace(IMPORT, ''))};\nexport const KIT_JS = ${lines(js)};\nexport const FONTS = ${JSON.stringify(fonts, null, 2)};\n`);
console.log(`Kit atualizado: css ${css.length}, js ${js.length} caracteres`);
