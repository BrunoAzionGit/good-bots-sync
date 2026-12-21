// Baixa o Azion Community Kit v1 para src/kit.mjs. O app serve esta cópia: a página recebe um token
// e não deve executar script de outro domínio. Depois de rodar, revise o diff antes de publicar.
import { writeFile } from 'node:fs/promises';
const BASE = 'https://community.azion.app/kit/v1/azion-community';
const [css, js] = await Promise.all(['css', 'js'].map(async (x) => {
  const r = await fetch(`${BASE}.${x}`); const t = await r.text();
  if (!r.ok || !t.includes(x === 'css' ? '.azc-header' : 'window.AzionCommunity')) throw new Error(`Resposta inesperada para ${x}: ${r.status}`);
  return t;
}));
const lines = (t) => `[\n${t.split('\n').map((l) => `  ${JSON.stringify(l)},`).join('\n')}\n].join('\\n')`;
await writeFile(new URL('../src/kit.mjs', import.meta.url), `// Gerado por scripts/update-kit.mjs a partir de ${BASE}.{css,js}. Não edite.\nexport const KIT_CSS = ${lines(css)};\nexport const KIT_JS = ${lines(js)};\n`);
console.log(`Kit atualizado: css ${css.length}, js ${js.length} caracteres`);
