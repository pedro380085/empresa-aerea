# atrasouvoo.com.br

Guia informativo sobre direitos do passageiro aéreo. Site estático, sem dependências.

## Editar

1. Preencha `site.config.json`: nome, OAB (`OAB/SP 000.000`), cidade, bio, foto (salve em `public/assets/`, vertical, proporção 3:4) e WhatsApp (`55` + DDD + número).
2. O texto do guia fica em `src/guia.html` e as perguntas em `src/faq.json`.
3. A política de privacidade fica em `src/privacidade.html`. Ao alterá-la, atualize `privacidadeAtualizadaEm`. Revise o texto antes de instalar análise, anúncios ou formulários.
4. Rode `node build.mjs`.

O build gera `index.html`, `privacidade.html`, `robots.txt`, `sitemap.xml` e `llms.txt` em `public/`. Não edite esses arquivos à mão.
Ao revisar o conteúdo jurídico, atualize `atualizadoEm`.

## Publicar

O site roda no Cloudflare Workers (arquivos estáticos). Rode `node build.mjs && npx wrangler deploy`.
Depois, cadastre o sitemap no Google Search Console e no Bing Webmaster Tools.

## Pontos jurídicos para acompanhar

- STF, Tema 1417 (CBA ou CDC): sem julgamento de mérito localizado até 23/12/2026.
- Resolução ANAC 807/2026: cumpre decisão judicial provisória.
- Resolução ANAC 280/2013: em processo de revisão.
