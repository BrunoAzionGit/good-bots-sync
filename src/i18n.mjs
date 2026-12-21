// Mensagens do servidor. Cada texto sai nos três idiomas e a página escolhe, então trocar de idioma não refaz a chamada.
export const LANGS = ['pt', 'en', 'es'];
const MSG = {
  noBots: ['Selecione ao menos um grupo de bots', 'Select at least one bot group', 'Seleccione al menos un grupo de bots'],
  unknownBot: ['Bot desconhecido: {id}', 'Unknown bot: {id}', 'Bot desconocido: {id}'],
  ripeStatus: ['RIPEstat respondeu "{status}"', 'RIPEstat answered "{status}"', 'RIPEstat respondió "{status}"'],
  noRanges: ['resposta sem faixas de IP', 'the response has no IP ranges', 'respuesta sin rangos de IP'],
  fewRanges: ['só {n} faixas (esperado: {min} ou mais)', 'only {n} ranges (expected {min} or more)', 'solo {n} rangos (se esperaban {min} o más)'],
  badRange: ['faixa inválida: {x}', 'invalid range: {x}', 'rango no válido: {x}'],
  refusedRange: ['faixa recusada, reservada ou larga demais: {x}', 'range refused, reserved or too wide: {x}', 'rango rechazado, reservado o demasiado amplio: {x}'],
  timeout: ['tempo esgotado', 'timed out', 'tiempo agotado'],
  noAccess: ['O token não tem acesso a Network Lists nesta conta ({status})', 'The token has no access to Network Lists in this account ({status})', 'El token no tiene acceso a Network Lists en esta cuenta ({status})'],
  azion: ['Azion {call}: {status} {detail}', 'Azion {call}: {status} {detail}', 'Azion {call}: {status} {detail}'],
  azionNoJson: ['Azion {call}: resposta sem JSON', 'Azion {call}: the response is not JSON', 'Azion {call}: respuesta sin JSON'],
  azionTimeout: ['A Azion demorou demais para responder. Confira a lista antes de repetir.', 'Azion took too long to answer. Check the list before you retry.', 'Azion tardó demasiado en responder. Revise la lista antes de repetir.'],
  badListId: ['ID de Network List inválido', 'Invalid Network List ID', 'ID de Network List no válido'],
  noList: ['Escolha uma Network List ou informe o nome da nova (até 250 caracteres)', 'Choose a Network List or enter a name for the new one (up to 250 characters)', 'Elija una Network List o escriba el nombre de la nueva (hasta 250 caracteres)'],
  sameName: ['Há {n} listas com o nome "{name}". Escolha pelo ID.', '{n} lists are named "{name}". Choose by ID.', 'Hay {n} listas con el nombre "{name}". Elija por ID.'],
  wrongType: ['A lista "{name}" é do tipo {type}. O sync precisa de uma lista IP/CIDR.', 'The list "{name}" is of type {type}. The sync needs an IP/CIDR list.', 'La lista "{name}" es de tipo {type}. La sincronización necesita una lista IP/CIDR.'],
  azionList: ['A lista "{name}" é mantida pela Azion e não pode ser alterada', 'The list "{name}" is maintained by Azion and cannot be changed', 'La lista "{name}" es mantenida por Azion y no se puede modificar'],
  allFailed: ['Nenhuma fonte respondeu. {detail}', 'No source answered. {detail}', 'Ninguna fuente respondió. {detail}'],
  failedKept: ['{error}. Itens atuais mantidos.', '{error}. Current items kept.', '{error}. Se mantienen los elementos actuales.'],
  failedNone: ['{error}. Nada foi incluído desta fonte.', '{error}. Nothing was added from this source.', '{error}. No se incluyó nada de esta fuente.'],
  held: ['A fonte deixou de cobrir {lost} de {total} itens atuais. Itens mantidos até você confirmar.', 'The source no longer covers {lost} of {total} current items. Items kept until you confirm.', 'La fuente dejó de cubrir {lost} de {total} elementos actuales. Se mantienen hasta que usted confirme.'],
  notReady: ['A versão mais recente da lista "{name}" está em "{state}". Compile ou apague essa versão no Console antes do sync, para não misturar as mudanças.', 'The newest version of the list "{name}" is in state "{state}". Build or delete that version in the Console before the sync, so the changes do not mix.', 'La versión más reciente de la lista "{name}" está en estado "{state}". Compile o elimine esa versión en la Console antes de sincronizar, para no mezclar los cambios.'],
  buildFailed: ['A lista {id} foi gravada, mas o build da versão {version} falhou: {detail}', 'List {id} was saved, but the build of version {version} failed: {detail}', 'La lista {id} se guardó, pero falló el build de la versión {version}: {detail}'],
  grew: ['A fonte passaria a cobrir {pct} a mais de endereços {family}. Itens mantidos até você confirmar.', 'The source would cover {pct} more {family} addresses. Items kept until you confirm.', 'La fuente pasaría a cubrir {pct} más de direcciones {family}. Se mantienen los elementos hasta que usted confirme.'],
  crossSite: ['Requisição recusada: ela não partiu desta página', 'Request refused: it did not come from this page', 'Solicitud rechazada: no salió de esta página'],
  empty: ['O resultado seria uma lista vazia', 'The result would be an empty list', 'El resultado sería una lista vacía'],
  tooMany: ['A lista ficaria com {n} itens. O limite da Azion é {max}.', 'The list would have {n} items. The Azion limit is {max}.', 'La lista quedaría con {n} elementos. El límite de Azion es {max}.'],
  stale: ['A lista ou as fontes mudaram desde a prévia. Gere a prévia de novo.', 'The list or the sources changed since the preview. Run the preview again.', 'La lista o las fuentes cambiaron desde la vista previa. Genérela de nuevo.'],
  notStored: ['A Azion gravou a lista {id}, mas {n} itens não voltaram na resposta. Confira no Console.', 'Azion saved list {id}, but {n} items are missing from the response. Check it in the Console.', 'Azion guardó la lista {id}, pero {n} elementos no volvieron en la respuesta. Revísela en la Console.'],
  notFound: ['Rota inexistente', 'Route not found', 'Ruta inexistente'],
  badToken: ['Cole o personal token da Azion inteiro, sem espaços nem quebras de linha', 'Paste the whole Azion personal token, with no spaces or line breaks', 'Pegue el personal token de Azion completo, sin espacios ni saltos de línea'],
  rejectedToken: ['A Azion recusou este token (401) na v4 e na v6. Confira se ele não expirou nem foi revogado.', 'Azion rejected this token (401) on v4 and v6. Check that it has not expired or been revoked.', 'Azion rechazó este token (401) en v4 y v6. Compruebe que no haya vencido ni se haya revocado.'],
  demoToken: ['Este é o modo demo: ele não fala com a Azion e só aceita os tokens de demonstração. Para usar seu token, rode "npm run dev".', 'This is demo mode: it does not talk to Azion and accepts only the demo tokens. To use your token, run "npm run dev".', 'Este es el modo demo: no se comunica con Azion y solo acepta los tokens de demostración. Para usar su token, ejecute "npm run dev".'],
  tooLarge: ['Corpo grande demais', 'Request body too large', 'Cuerpo demasiado grande'],
  badJson: ['JSON inválido', 'Invalid JSON', 'JSON no válido'],
  raw: ['{x}', '{x}', '{x}'],
};
/** Texto nos três idiomas. Um parâmetro também pode ser um texto já traduzido. */
export const text = (key, params = {}) => Object.fromEntries(LANGS.map((l, i) => [l, MSG[key][i].replace(/\{(\w+)\}/g, (_, k) => String(params[k]?.[l] ?? params[k]))]));

export class AppError extends Error {
  constructor(status, key, params) { const i18n = text(key, params); super(i18n.pt); this.status = status; this.i18n = i18n; }
}
