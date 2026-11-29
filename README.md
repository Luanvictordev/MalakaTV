# MalakaTV — Guias de ARPG

Hub independente feito por fã para reunir as builds, guias de atos, estratégias de farm e ferramentas recomendadas pelo canal [MalakaTV](https://www.youtube.com/@MalakaTV).

Começou focado em **Path of Exile 1** e já conta com estrutura preparada para **Path of Exile 2** e **Hero Siege**, liberados conforme a abertura das respectivas temporadas.

## O que tem no site

- **Builds da liga**: vitrine de league starters e builds em destaque com busca instantânea por skill, classe/ascendancy e tags, além de página dedicada com vídeo embutido e compartilhamento.
- **Guias e Farms**: guias de atos, Atlas e estratégias de farm da primeira semana em cards diretos.
- **Ferramentas**: catálogo organizado por categoria (comércio, leveling, overlays, filtros e builds) com busca rápida e explicação de cada site.
- **Painel `/admin`**: editor protegido por autenticação para atualizar textos, jogos, builds, guias, links e imagens sem precisar mexer no código.

## Stack

- **Next.js 15** (App Router) & **React 19**
- **TypeScript**
- **Tailwind CSS v4** & **Lucide Icons**
- **Site estático** (`output: "export"`) no **Cloudflare Pages**, com o painel `/admin` em Pages Functions que gravam o conteúdo por commit no GitHub. Veja [`docs/adr/0001-site-estatico-no-cloudflare-pages.md`](docs/adr/0001-site-estatico-no-cloudflare-pages.md).

## Rodando localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`. O conteúdo vem dos JSONs em `content/`; edite-os direto no código.

O painel `/admin` depende das Functions e não roda no `npm run dev`. Para testá-lo:

```bash
npm run build
npx wrangler pages dev out
```

com um arquivo `.dev.vars` (ignorado pelo git) contendo as variáveis abaixo. Atenção: com `GITHUB_TOKEN` preenchido, salvar no painel faz commit de verdade no repositório.

## Deploy (Cloudflare Pages)

Projeto ligado ao GitHub, branch `main`, comando de build `npm run build`, diretório de saída `out`, `NODE_VERSION=22`. Variáveis de ambiente:

| Variável | Para quê |
| --- | --- |
| `ADMIN_PASSWORD` | senha do `/login` |
| `ADMIN_SESSION_SECRET` | texto longo e aleatório que assina a sessão |
| `GITHUB_TOKEN` | token fine-grained só deste repositório, com permissão *Contents: read and write* |
| `GITHUB_REPO` | `Luanvictordev/MalakaTV` |
| `GITHUB_BRANCH` | opcional, padrão `main` |
| `NEXT_PUBLIC_SITE_URL` | opcional, padrão `https://malakatv.pages.dev` |

Em *Settings → Functions*, deixe o modo de limite diário em **fail open**.

Para manter vivos os links antigos de `malakatv.netlify.app`, publique `deploy/netlify-redirect` no projeto do Netlify (só tem um `_redirects`).

---

Desenvolvido por **Luan Victor** — [GitHub](https://github.com/Luanvictordev)
