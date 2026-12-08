# web-kontal

Frontend do **Kontal** — gestão financeira e contábil para micro e
pequenas empresas do Simples Nacional e escritórios de contabilidade
terceirizados. Next.js + React.

Next.js 16 + React 19 sobre a [`api-kontal`](https://github.com/usepresencia/api-kontal), em
`kontal.web.presencia.com.br` (a API fica em `kontal.api.presencia.com.br`). O login é o da central da Presencia (`auth.web.presencia.com.br`).

## Arquitetura de pastas

```
src/
  app/
    (auth)/                  entrada: /convites, /acesso-negado, /sem-ambiente, /erro-de-acesso
    (app)/<rota>/            telas autenticadas, com o layout do shell
      _components/ _hooks/ _utils/   exclusivos da rota
    (dev)/design             conferência do tema (só em desenvolvimento)
    api/auth/                inicia (login) e conclui (callback) o login no auth
    api/tenant/              abre a empresa do usuário (a de `?empresa=`, a do cookie ou a primeira ativa) e segue para a home
  actions/                   Server Actions (tudo que escreve na API)
  lib/
    _components/             componentes compartilhados (ui/, shell/, paginação...)
    _hooks/ _utils/          compartilhados (dinheiro, datas, paginação, formulários)
    api/                     cliente server-only e schemas zod das respostas
    auth/ security/          sessão do auth, CSP e cabeçalhos
  proxy.ts                   CSP com nonce e checagem otimista de sessão
```

## Como contribuir

Usamos [Commitizen](https://commitizen.github.io/cz-cli/) e
[Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/).
Em vez de `git commit`, use:

```bash
npm run commit
```

Commits fora do padrão não passam no CI (`commitlint`).

## Rodando localmente

O pacote `@usepresencia/auth` vem do GitHub Packages: para instalar, exporte `NODE_AUTH_TOKEN` com um token do GitHub com escopo `read:packages`.

Portas: api-kontal `3000`, web-kontal `3002`, auth (telas) `3340`.

1. Suba o `api-auth-presencia` e o `web-auth-presencia`, com um client `web-kontal` em `AUTH_CLIENTS`: callback `http://localhost:3002/api/auth/callback`, retorno do logout `http://localhost:3002`, resource `urn:presencia:api-kontal`, audience `api-kontal`, scope `api` e claims `platformRole` e `kontalMemberships`.
2. Suba a api-kontal com `AUTH_ISSUER` no mesmo endereço do auth.
3. Aqui: `docker compose up -d redis`, preencha o `.env.local`, e rode `npm ci` e `npm run dev -- -p 3002`.

| Variável             | Uso                                                   |
| -------------------- | ----------------------------------------------------- |
| `KONTAL_API_URL`     | Endereço da api-kontal, chamada pelo servidor         |
| `APP_URL`            | Endereço público deste app                            |
| `AUTH_ISSUER`        | Endereço do auth                                      |
| `AUTH_CLIENT_ID`     | `web-kontal`                                          |
| `AUTH_CLIENT_SECRET` | Segredo do client, o mesmo de `AUTH_CLIENTS`          |
| `REDIS_URL`          | Redis das sessões (`redis://localhost:6380` no local) |
| `SESSION_KEY`        | Chave de cifra das sessões: `openssl rand -base64 32` |

Trocar a `SESSION_KEY` encerra todas as sessões.

## Tema e tokens

O tema fica em `src/app/globals.css`, em duas camadas: a da marca (valores do brand board) e a semântica
(`bg-background`, `text-primary`, `text-positive`...). Os componentes só usam a camada semântica; cores
`brand-*` existem só para a página `/design`, que mostra os tokens em desenvolvimento.

`npm run lint` falha se achar hex, `rgb(`, `hsl(`, valor arbitrário de cor ou cor padrão do Tailwind
fora do `globals.css` (regra em `src/lib/_utils/token-rules.ts`). Accent só aparece sobre Ink; Positive e
Negative só em valores e estados financeiros.

## Segurança

O web-kontal é um BFF: o navegador nunca fala com a api-kontal nem recebe token. O cookie `httpOnly`
leva só o identificador da sessão; os tokens ficam cifrados no Redis e são usados e renovados pelo
servidor do Next (`src/lib/auth/`). Toda página chama `requireSession()`, que confirma a sessão na
api-kontal a cada requisição; a autorização é da API. Toda resposta da API passa por um schema zod
antes de chegar à tela.

`src/proxy.ts` aplica a CSP com nonce e os cabeçalhos de segurança (`src/lib/security/csp.ts`).
`dangerouslySetInnerHTML` é erro de lint. Redirects só aceitam caminhos internos (`isSafeInternalPath`).

## Login e sessão

| Situação                    | O que acontece                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Página protegida sem sessão | `/api/auth/login`, que leva ao auth e volta por `/api/auth/callback` ao caminho pedido, passando por `/api/tenant`, que abre a empresa quando a página depende dela |
| Sessão encerrada ou vencida | `/sessao-expirada` reinicia o login                                                                                                                                 |
| API recusa o token          | `/sessao-expirada?motivo=recusada`, que espera o clique                                                                                                             |
| Empresa sem ambiente        | `/sem-ambiente`, com a volta para o login do auth                                                                                                                   |
| Sem acesso ao Kontal        | `/acesso-negado`, com a opção de sair                                                                                                                               |
| Auth ou Redis fora do ar    | Aviso de indisponibilidade, sem encerrar a sessão                                                                                                                   |
| Sair                        | Encerra a sessão local e a central, sem confirmação, e volta ao login                                                                                               |
| Convite de conta nova       | A senha é criada no auth (`/password/create`), que volta ao convite                                                                                                 |

A sessão dura 7 dias sem uso e 14 no total.

## Qualidade

```bash
npm run lint
npm run typecheck
npm run format
npm test
```

O CI roda commitlint, `prettier --check`, lint, typecheck, testes (Vitest) e build.
