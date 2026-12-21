// CIDRs como { v: 4|6, n: BigInt, len }, com bits de host zerados.
const BITS = { 4: 32, 6: 128 };

function toInt(addr) {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(addr)) {
    const o = addr.split('.').map(Number);
    return o.every((x) => x <= 255) ? { v: 4, n: o.reduce((a, x) => (a << 8n) | BigInt(x), 0n) } : null;
  }
  if (!/^[0-9a-f:]+$/i.test(addr)) return null;
  const halves = addr.split('::');
  if (halves.length > 2) return null;
  const [h, t] = halves.map((s) => (s ? s.split(':') : []));
  const gap = 8 - h.length - (t?.length ?? 0);
  if (t ? gap < 1 : gap !== 0) return null;
  const g = [...h, ...Array(gap).fill('0'), ...(t ?? [])];
  return g.every((x) => /^[0-9a-f]{1,4}$/i.test(x)) ? { v: 6, n: g.reduce((a, x) => (a << 16n) | BigInt(`0x${x}`), 0n) } : null;
}

export function parse(raw) {
  const m = /^([^/\s]+)(?:\/(\d{1,3}))?$/.exec(String(raw).trim());
  const a = m && toInt(m[1]);
  if (!a) return null;
  const len = m[2] === undefined ? BITS[a.v] : Number(m[2]);
  if (len > BITS[a.v]) return null;
  const host = BigInt(BITS[a.v] - len);
  return { v: a.v, n: (a.n >> host) << host, len };
}

export function format({ v, n, len }) {
  if (v === 4) return `${[24n, 16n, 8n, 0n].map((s) => (n >> s) & 255n).join('.')}/${len}`;
  const g = Array.from({ length: 8 }, (_, i) => ((n >> BigInt(112 - 16 * i)) & 0xffffn).toString(16));
  // RFC 5952: a maior sequência (>= 2) de grupos zero vira "::".
  let best = [0, 0];
  for (let i = 0; i < 8; i++) { let j = i; while (g[j] === '0') j++; if (j - i > best[1]) best = [i, j - i]; }
  return `${best[1] < 2 ? g.join(':') : `${g.slice(0, best[0]).join(':')}::${g.slice(best[0] + best[1]).join(':')}`}/${len}`;
}

export const contains = (a, b) => a.v === b.v && a.len <= b.len && (b.n >> BigInt(BITS[a.v] - a.len)) === (a.n >> BigInt(BITS[a.v] - a.len));
const order = (a, b) => a.v - b.v || (a.n < b.n ? -1 : a.n > b.n ? 1 : a.len - b.len);

/** Menor conjunto de CIDRs que cobre exatamente os mesmos endereços. */
export function collapse(cidrs) {
  const out = [];
  for (let c of [...cidrs].sort(order)) {
    if (out.length && contains(out.at(-1), c)) continue;
    // Junta com o vizinho enquanto os dois forem metades do mesmo bloco.
    for (let p = out.at(-1); p && p.v === c.v && p.len === c.len; p = out.at(-1)) {
      const parent = { ...p, len: p.len - 1, n: (p.n >> BigInt(BITS[p.v] - p.len + 1)) << BigInt(BITS[p.v] - p.len + 1) };
      if (!contains(parent, c)) break;
      out.pop(); c = parent;
    }
    out.push(c);
  }
  return out;
}

const RESERVED = ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.2.0/24', '192.168.0.0/16', '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/3', '2001:db8::/32'].map(parse);
const GLOBAL_V6 = parse('2000::/3');
export const isPublic = (c) => !RESERVED.some((r) => contains(r, c) || contains(c, r)) && (c.v === 4 || contains(GLOBAL_V6, c));

/** Quantos endereços de `next` não estão em `prev`. As duas listas passam por collapse, então não há sobreposição dentro de cada uma. */
export function uncovered(next, prev) {
  const size = (c) => 1n << BigInt(BITS[c.v] - c.len), old = collapse(prev);
  return collapse(next).reduce((sum, c) => old.some((o) => contains(o, c)) ? sum : sum + size(c) - old.reduce((a, o) => contains(c, o) ? a + size(o) : a, 0n), 0n);
}
