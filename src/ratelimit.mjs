// Sugestão de regras de rate limit para o Firewall da Azion. O app só mostra: aplicar é decisão de quem opera o Firewall,
// e assim o token continua precisando apenas de Network Lists.
// Os valores são ponto de partida deste projeto, por IP de cliente. Nem a Azion nem os donos dos bots publicam esses números.
const LIMITS = {
  google: { ua: 'Google', rate: 20, burst: 40 }, // folga maior: 429 demais reduz o rastreamento e pode parar anúncios
  meta: { ua: 'facebookexternalhit|meta-external|meta-webindexer', rate: 10, burst: 20 },
  tiktok: { ua: 'Bytespider', rate: 2, burst: 5 },
};
export const limitOf = (group) => LIMITS[group];

const net = (operator, id) => ({ variable: '${network}', operator, conditional: 'if', argument: id });
const agent = (operator, conditional, ua) => ({ variable: '${header_user_agent}', operator, conditional, argument: ua });

/** groups: [{ id, name }] escolhidos. Sem listId (lista ainda não criada) só devolve os limites. */
export function rateLimit(groups, listId) {
  const limits = groups.map((g) => ({ id: g.id, name: g.name, ...LIMITS[g.id] }));
  if (!listId) return { limits, rules: null, exception: null };
  const id = Number(listId);
  return {
    limits,
    // IP na lista E User-Agent do bot: um sem o outro não ganha o limite próprio.
    rules: limits.map((l) => ({
      name: `Good Bots - ${l.name}`, active: true,
      criteria: [[net('is_in_list', id), agent('matches', 'and', l.ua)]],
      behaviors: [{ type: 'set_rate_limit', attributes: { type: 'second', limit_by: 'client_ip', average_rate_limit: l.rate, maximum_burst_size: l.burst } }],
    })),
    // Bloco para somar à regra geral. Usa "ou": quem está na lista com outro User-Agent continua no limite geral.
    exception: [net('is_not_in_list', id), agent('does_not_match', 'or', limits.map((l) => l.ua).join('|'))],
  };
}
