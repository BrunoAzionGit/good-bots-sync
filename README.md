# Good Bots Sync

![Good Bots Sync em modo demo: escolha dos bots e prévia do sync](docs/good-bots-sync-demo.png)

Busca os IPs publicados de Google, Meta e TikTok/ByteDance e mantém uma Network List da Azion em dia, em contas v4 e v6.
Roda como página (local ou Azion Function) e como CLI, para agendar. Sem dependências, Node 21+.

```bash
npm run dev:demo   # http://localhost:8799, Azion simulada, token "demo-token-demo-token" (v4) ou "demo-token-v6-demo-token"
npm run dev        # http://localhost:8798, conta real, token digitado na página
npm test
```

## Fontes

| Grupo | Fonte (`id`) | Incluída ao marcar o grupo | Origem |
|---|---|---|---|
| `google` | `google-common`, `google-special` | sim | JSON oficial do Google |
| | `google-fetchers` | não | JSON oficial do Google |
| | `google-merchant` | não | Google Merchant Center: `google-common` + `google-special` |
| `meta` | `meta` | sim | AS32934, o ASN que a Meta documenta, lido no RIPEstat |
| `tiktok` | `bytespider` | sim | Página do Bytespider no Toutiao Search |

- `google-merchant` é a opção para e-commerce (Storebot-Google, Googlebot e Googlebot-Image). O Google não publica IPs só do Merchant Center, então ela traz as duas listas oficiais e substitui `google-common` e `google-special` quando marcada. O Google recomenda conferir o Storebot por DNS reverso, porque os IPs mudam: mantenha o sync diário ligado.
- Fora de propósito: `user-triggered-fetchers.json` (apps de terceiros no App Engine saem por esses IPs) e a rede TikTok/ByteDance (AS396986, AS138699), que não é lista de bots. O TikTokSpider não tem lista oficial de IPs.
- A Meta também não separa crawlers do resto: o AS32934 é a rede inteira dela. A documentação da Meta sugere o RADB; usamos o RIPEstat porque uma Function não faz `whois`. Ele traz só o que está anunciado, então pode ser mais estreito que o RADB.
- A página do Toutiao é HTML: se o layout mudar, a fonte falha e os itens atuais ficam como estão.

## Interface

Usa o [Azion Community Kit v1](https://community.azion.app/components): cabeçalho, rodapé, tema claro/escuro e classes `azc-*`.
O app serve uma cópia do kit (`src/kit.mjs`), porque a página recebe um token e não deve executar script de outro domínio.
Para atualizar: `npm run kit`, revise o diff e rode os testes. O login do kit fica desligado.
Tema claro/escuro e idioma (PT, EN, ES) ficam no cabeçalho. Os textos do servidor estão em `src/i18n.mjs` e os da página em `src/ui.mjs`.

## Publicação

No ar em https://indexbots.azion.app. Para publicar uma nova versão: `npm run deploy`. A propagação pode levar alguns minutos, e nesse tempo a URL alterna entre a versão nova e a antiga.

O token vai no header `Authorization`: a plataforma remove headers `X-Azion-*` antes da Function. Uma regra redireciona HTTP para HTTPS.

## Segurança

O critério é o menor privilégio: na dúvida, o app não libera.

- **Seleção:** nenhum bot vem marcado. Só entram fontes publicadas ou indicadas pelo dono do bot.
- **Faixas:** cada fonte tem um tamanho máximo de prefixo. Faixa reservada, privada ou mais larga que o limite derruba a fonte inteira, e os itens atuais ficam.
- **Mudança grande:** crescer ou encolher demais exige confirmação.
- **Token:** vai num header, não é gravado nem logado. Use um de menor privilégio e validade curta. No GitHub, ele fica num secret.
- **Página:** CSP sem terceiros e sem inline; scripts, estilos e fontes são servidos pelo app. Chamadas de outros sites são recusadas.
- **Workflow:** actions fixadas por commit e permissão só de leitura.

Risco que permanece: IP não prova identidade. O AS32934 é a rede inteira da Meta, e as rotas do RIPEstat refletem o BGP, sujeito a anúncio indevido. Por isso, combine a lista com o User-Agent e não a use para pular o WAF.

## Aplicação no Firewall e rate limit

A Network List só age quando uma regra do Firewall a usa. Depois da prévia, o app mostra o passo **Aplique no Firewall**, com limites sugeridos e, após o sync, as regras em JSON com o ID da lista. O app não altera o Firewall.

| Bot | Média por IP | Burst | User-Agent (regex) |
|---|---|---|---|
| Google | 20 req/s | 40 | `Google` |
| Meta | 10 req/s | 20 | `facebookexternalhit\|meta-external\|meta-webindexer` |
| TikTok / ByteDance | 2 req/s | 5 | `Bytespider` |

São valores iniciais deste projeto, não oficiais: ajuste pelos logs. O critério de User-Agent exige o WAF ativo no Firewall, e o de rede exige o Network Shield.

*Set Rate Limit* não interrompe as regras seguintes. Se houver um rate limit geral, some a ele o bloco de exceção que o app gera. A exceção vale só para IP da lista **e** User-Agent do bot.

- [Guia da Azion: aplique um rate limit aos endereços de uma lista](https://www.azion.com/pt-br/documentacao/guias/seguranca-de-aplicacoes/bots-e-rede/rate-limit-lista/)
- [Rules Engine do Firewall](https://www.azion.com/pt-br/documentacao/plataforma/firewall/rules-engine/)
- [Google: efeito do 429 no rastreamento](https://developers.google.com/crawling/docs/crawlers-fetchers/reduce-crawl-rate)

## Referências

| Fonte | Documentação oficial | Dados |
|---|---|---|
| `google-merchant` | [Problemas de rastreamento de produtos](https://support.google.com/merchants/answer/14990960) | os dois JSON abaixo |
| `google-common` | [Common crawlers](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers) | [common-crawlers.json](https://developers.google.com/static/crawling/ipranges/common-crawlers.json) |
| `google-special` | [Special-case crawlers](https://developers.google.com/crawling/docs/crawlers-fetchers/google-special-case-crawlers) | [special-crawlers.json](https://developers.google.com/static/crawling/ipranges/special-crawlers.json) |
| `google-fetchers` | [User-triggered fetchers](https://developers.google.com/crawling/docs/crawlers-fetchers/google-user-triggered-fetchers) | [user-triggered-fetchers-google.json](https://developers.google.com/static/crawling/ipranges/user-triggered-fetchers-google.json) |
| `meta` | [Meta Web Crawlers](https://developers.facebook.com/documentation/sharing/webmasters/web-crawlers) | [AS32934](https://stat.ripe.net/AS32934) |
| `bytespider` | [About Bytespider](https://zhanzhang.toutiao.com/docs/intro/26899) (em chinês) | a mesma página |

Os IPs de cada fonte aparecem na página, em **Ver IPs**, e em `POST /api/ranges`, que exige token como as outras rotas.

## Como o sync funciona

- Cada item criado leva o comentário `#goodbots:<fonte>`. Só esses itens são alterados; os cadastrados à mão ficam.
- A seleção é o estado final: fonte desmarcada sai da lista. Para seleções diferentes, use listas diferentes.
- CIDRs vizinhos são agrupados sem mudar os endereços cobertos.
- Fonte fora do ar, com poucas faixas, ou com faixa reservada ou larga demais: os itens atuais dela são mantidos.
- Se a fonte deixar de cobrir mais da metade dos itens, ou passar a cobrir mais de 25% de endereços novos em IPv4 ou IPv6, a mudança fica retida até você confirmar (`--force`).
- A página só aplica a prévia que você viu. Se algo mudou no meio, ela pede outra.

## Conta e versão da API

Sempre que recebe um token, o app identifica a versão da conta e mostra o client ID. Ele lê `/workspace/applications` na v4 e na v6: a versão que a conta não usa responde `400` com código `10111`. O client ID vem de `/iam/account`. Se nenhuma das duas responder, segue como v4 e marca "presumida".

| | v4 | v6 |
|---|---|---|
| Gravação | muda a lista direto | cria uma versão nova e faz o build |
| Chega ao tráfego | em cerca de 2 minutos | **só quando você publicar um Release com a versão** |
| Rascunho aberto na lista | não existe | o sync recusa, para não misturar mudanças |

A v6 segue a documentação da Azion, que está em *Preview*. Ela foi testada só com a API simulada.

## CLI e agendamento

```bash
node cli.mjs --bots google,meta --print                                # só os CIDRs, sem token
AZION_TOKEN=... node cli.mjs --bots google,meta --list "Good Bots"     # prévia
AZION_TOKEN=... node cli.mjs --bots google,meta --list "Good Bots" --apply
```

`--list` atualiza a lista com esse nome ou cria uma. `--list-id` usa o ID. O código de saída é 1 se alguma fonte falhar.

Para rodar todo dia pelo GitHub Actions, crie no repositório o secret `GOOD_BOTS_AZION_TOKEN` e a variável `GOOD_BOTS_ENABLED=true`. Defina também `GOOD_BOTS` com os bots (ex.: `google`): sem ela o job falha, porque nada é liberado por padrão. `GOOD_BOTS_LIST` é opcional (padrão `Good Bots`).

## Na regra de firewall

A lista não faz nada até uma regra usá-la no critério *Network*. IP de bot não garante requisição legítima: prefira usar a lista para isentar de rate limit ou Bot Manager, combinada com o User-Agent, e não para pular o WAF.

## Isenção de responsabilidade

Este app é mantido pela comunidade, não pela Azion, e não tem suporte da Azion. Ele é oferecido como está, sem garantias.

As faixas de IP vêm de fontes públicas de terceiros. Elas podem mudar, estar incompletas ou conter erros, e estar na lista não garante que uma requisição seja legítima.

Revise a prévia antes de sincronizar. O uso da lista e os efeitos na sua conta são de sua responsabilidade. A Azion não se responsabiliza por bloqueios, liberações indevidas, indisponibilidade ou outros danos decorrentes do uso deste app.

Google, Meta, TikTok e ByteDance são marcas de seus donos. Este app não tem vínculo com essas empresas nem é endossado por elas.

## Licença

[MIT](LICENSE). As fontes e o Azion Community Kit têm termos próprios: veja [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Para relatar uma falha de segurança, siga o [SECURITY.md](SECURITY.md).
