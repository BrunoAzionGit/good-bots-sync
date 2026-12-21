# Good Bots Sync

Busca os IPs publicados de Google, Meta e TikTok/ByteDance e mantém uma Network List da Azion em dia, em contas v4 e v6.
Roda como página (local ou Azion Function) e como CLI, para agendar. Sem dependências, Node 21+.

```bash
npm run dev:demo   # http://localhost:8798, Azion simulada, token "demo-token-demo-token" (v4) ou "demo-token-v6-demo-token"
npm run dev        # http://localhost:8798, conta real, token digitado na página
npm test
```

## Fontes

| Grupo | Fonte (`id`) | Padrão | Origem |
|---|---|---|---|
| `google` | `google-common`, `google-special` | sim | JSON oficial do Google |
| | `google-fetchers`, `google-user-content` | não | JSON oficial do Google |
| `meta` | `meta` | sim | AS32934, o ASN que a Meta documenta, lido no RIPEstat |
| `tiktok` | `bytespider` | sim | Página do Bytespider no Toutiao Search |
| | `tiktok-network` | não | AS396986 e AS138699 no RIPEstat. **Não é lista oficial de bots** |

- O TikTokSpider não tem lista oficial de IPs. `tiktok-network` libera a rede inteira da empresa.
- A Meta também não separa crawlers do resto: o AS32934 é a rede inteira dela. A documentação da Meta sugere o RADB; usamos o RIPEstat porque uma Function não faz `whois`. Ele traz só o que está anunciado, então pode ser mais estreito que o RADB.
- A página do Toutiao é HTML: se o layout mudar, a fonte falha e os itens atuais ficam como estão.

## Interface

Usa o [Azion Community Kit v1](https://community.azion.app/components): cabeçalho, rodapé, tema claro/escuro e classes `azc-*`.
O app serve uma cópia do kit (`src/kit.mjs`), porque a página recebe um token e não deve executar script de outro domínio.
Para atualizar: `npm run kit`, revise o diff e rode os testes. O login do kit fica desligado.
Tema claro/escuro e idioma (PT, EN, ES) ficam no cabeçalho. Os textos do servidor estão em `src/i18n.mjs` e os da página em `src/ui.mjs`.

## Como o sync funciona

- Cada item criado leva o comentário `#goodbots:<fonte>`. Só esses itens são alterados; os cadastrados à mão ficam.
- A seleção é o estado final: fonte desmarcada sai da lista. Para seleções diferentes, use listas diferentes.
- CIDRs vizinhos são agrupados sem mudar os endereços cobertos.
- Fonte fora do ar, com poucas faixas, ou com faixa reservada ou larga demais: os itens atuais dela são mantidos.
- Se a fonte deixar de cobrir mais da metade dos itens atuais, a mudança fica retida até você confirmar (`--force`).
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

Para rodar todo dia pelo GitHub Actions, crie no repositório o secret `GOOD_BOTS_AZION_TOKEN` e a variável `GOOD_BOTS_ENABLED=true`. As variáveis `GOOD_BOTS` (padrão `google,meta,tiktok`) e `GOOD_BOTS_LIST` (padrão `Good Bots`) são opcionais.

## Na regra de firewall

A lista não faz nada até uma regra usá-la no critério *Network*. IP de bot não garante requisição legítima: prefira usar a lista para isentar de rate limit ou Bot Manager, combinada com o User-Agent, e não para pular o WAF.
