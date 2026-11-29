# 0001 — Site estático no Cloudflare Pages

**Status:** aceito (2026-11-29)

## Contexto

O site passou por duas hospedagens que não aguentaram o tráfego:

- **Vercel (Hobby):** estourou o limite de CPU ativa e as funções ficaram bloqueadas. O app era 100% renderizado no servidor.
- **Netlify (plano de créditos):** migrado em 24/11 e suspenso em 29/11, com 330 de 300 créditos usados. Só as visitas gastaram cerca de 122 créditos em 4 dias (~116 mil requisições, 81 créditos de banda), o que dá algo como 900 por mês. Os deploys de teste em produção gastaram mais 135.

Ambos cobram por uso de servidor (CPU, requisições, banda). O site tem bem mais visitas do que o plano grátis deles comporta.

## Decisão

O site público é **100% estático** (`output: "export"`) e fica no **Cloudflare Pages**, onde requisições e banda de arquivos estáticos são ilimitadas e grátis. Nenhuma visita executa código.

- O conteúdo vive em `content/*.json` e é embutido no build.
- O `/admin` roda em **Pages Functions** (`functions/`), que só são acionadas por quem edita. Elas gravam os JSON (e as imagens, em `public/media/`) por **commit no GitHub**; o Cloudflare refaz o build sozinho (cerca de 2 min).
- Miniaturas da Atlas Tree e imagens OG são geradas no build.

## Alternativas descartadas

- **Next.js via OpenNext em Cloudflare Workers (plano grátis):** limite de 10 ms de CPU por requisição, que um render do Next, as imagens OG e a miniatura do atlas ultrapassam (erro 1102).
- **Ficar na Vercel ou no Netlify:** o limite grátis é consumido por visita (CPU, banda ou créditos) e a suspensão vale pelo ciclo inteiro.
- **Domínio próprio:** custa dinheiro e o projeto é uma fanpage sem receita. Os links antigos são preservados por redirecionamento (`deploy/netlify-redirect`).

## Consequências

- Edições feitas no painel levam ~2 min para aparecer no site público.
- Cada salvamento é um build. O plano grátis do Pages permite 500 builds por mês, então vale salvar em lotes em vez de uma edição por vez.
- O limite que sobra é o das Functions (100 mil requisições por dia e 10 ms de CPU), usadas só pelo painel. Em modo "fail open" o site estático nunca é afetado se esse limite for atingido.
- Não existe mais `npm run dev` com painel funcionando: para testar o admin localmente, use `npm run build` e `npx wrangler pages dev out` com um arquivo `.dev.vars`.
