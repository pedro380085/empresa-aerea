// Gera os arquivos de public/ a partir de src/ e site.config.json.
// Uso: node build.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const ler = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const gravar = (p, t) => writeFileSync(new URL(p, import.meta.url), t);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const texto = (h) => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

const cfg = JSON.parse(ler("site.config.json"));
const adv = cfg.advogado;
const url = cfg.dominio;
const faq = JSON.parse(ler("src/faq.json"));
const porExtenso = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dataBr = porExtenso(cfg.atualizadoEm);

const fone = adv.whatsapp.replace(/\D/g, "");
if (fone && !/^55\d{10,11}$/.test(fone)) throw new Error("whatsapp deve ter 55 + DDD + número, por exemplo 5511912345678");
if (adv.foto && !existsSync(new URL(`public/${adv.foto}`, import.meta.url))) throw new Error(`foto não encontrada: ${adv.foto}`);

// Sem número configurado, os botões levam à seção de contato em vez de abrir um link quebrado.
const wa = (msg) => fone
  ? `href="https://wa.me/${fone}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"`
  : `href="#contato"`;

const guia = ler("src/guia.html")
  .replace(/\{\{CTA\|([^|]+)\|([^|]+)\|([^|]+)\|([^}]+)\}\}/g, (_, metal, titulo, corpo, msg) =>
    `<aside class="chamada ${metal}"><div><p class="titulo">${titulo}</p><p>${corpo}</p></div><a class="botao escuro" ${wa(msg)}>Entrar em contato</a></aside>`)
  .replaceAll("{{DATA_BR}}", dataBr);

const secoes = [...guia.matchAll(/<section id="([^"]+)" data-toc="([^"]+)">\s*<h2>(.*?)<\/h2>\s*(?:<p class="resposta">(.*?)<\/p>)?/gs)]
  .map(([, id, toc, titulo, resposta]) => ({ id, toc, titulo: texto(titulo), resposta: resposta && texto(resposta) }));

const org = { "@type": "Organization", "@id": `${url}/#site`, name: cfg.nomeSite, url: `${url}/` };
const autor = adv.nome && {
  "@type": "Person", "@id": `${url}/#advogado`, name: adv.nome, jobTitle: "Advogado", url: `${url}/#advogado`,
  knowsAbout: ["Direito do Consumidor", "Direitos do passageiro aéreo"],
  ...(adv.oab && { identifier: { "@type": "PropertyValue", propertyID: "OAB", value: adv.oab } }),
  ...(adv.foto && { image: `${url}/${adv.foto}` }),
  ...(adv.site && { sameAs: [`${adv.site}/equipe`], worksFor: { "@type": "LegalService", name: adv.escritorio, url: adv.site } }),
};
const jsonld = {
  "@context": "https://schema.org",
  "@graph": [
    org,
    { "@type": "WebSite", "@id": `${url}/#website`, url: `${url}/`, name: cfg.nomeSite, inLanguage: "pt-BR", publisher: { "@id": org["@id"] } },
    ...(autor ? [autor] : []),
    {
      "@type": "Article", "@id": `${url}/#guia`, mainEntityOfPage: `${url}/`, inLanguage: "pt-BR",
      headline: "Voo atrasado ou cancelado: conheça os direitos do passageiro",
      description: "Guia sobre os direitos do passageiro aéreo no Brasil segundo o CDC, o CBA e as normas da ANAC.",
      image: `${url}/assets/og.png`, dateModified: cfg.atualizadoEm, datePublished: cfg.atualizadoEm,
      author: autor ? { "@id": autor["@id"] } : { "@id": org["@id"] }, publisher: { "@id": org["@id"] },
      about: secoes.filter((s) => s.id !== "glossario").map((s) => ({ "@type": "Thing", name: s.toc })),
      speakable: { "@type": "SpeakableSpecification", cssSelector: [".resposta"] },
    },
    {
      "@type": "FAQPage", "@id": `${url}/#perguntas`, inLanguage: "pt-BR",
      mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ],
};

const troca = {
  URL: url, SITE: cfg.nomeSite, DATA_ISO: cfg.atualizadoEm, DATA_BR: dataBr, GUIA: guia,
  PRIVACIDADE_ISO: cfg.privacidadeAtualizadaEm, PRIVACIDADE_BR: porExtenso(cfg.privacidadeAtualizadaEm), ESCRITORIO_NOME: esc(adv.escritorio),
  JSONLD: JSON.stringify(jsonld).replace(/</g, "\\u003c"),
  SUMARIO: secoes.map((s) => `<li><a href="#${s.id}">${s.toc}</a></li>`).join(""),
  FAQ: faq.map(([q, a]) => `<details><summary><h3>${esc(q)}</h3></summary><p>${esc(a)}</p></details>`).join("\n    "),
  NOME: esc(adv.nome || "[Nome do advogado]"),
  OAB: esc([adv.oab || "[OAB/UF número]", adv.cidade].filter(Boolean).join(", ")),
  BIO: esc(adv.bio || "[Apresentação: formação, áreas de atuação e experiência comprovável.]"),
  ESCRITORIO: adv.site ? `<p><a href="${adv.site}">Conheça o site do escritório</a></p>` : "",
  FOTO: adv.foto ? `<img src="${adv.foto}" alt="Foto de ${esc(adv.nome)}" width="545" height="545" loading="lazy">` : `<span>[Foto do advogado]</span>`,
  CONTATO: fone
    ? `<a class="botao grande" ${wa("Olá! Li o guia do site e gostaria de tirar uma dúvida sobre o meu voo.")}>Conversar pelo WhatsApp</a>`
    : `<p class="pendente">[Número de WhatsApp a configurar]</p>`,
  RODAPE: esc([adv.nome || "[Nome do advogado]", adv.oab || "[OAB/UF número]"].join(", ")),
};
const montar = (arquivo) => ler(arquivo)
  .replace(/\{\{WA\|([^}]+)\}\}/g, (_, m) => wa(m))
  .replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => { if (!(k in troca)) throw new Error(`marcador desconhecido: ${m}`); return troca[k]; });
const html = montar("src/pagina.html");
gravar("public/index.html", html);
gravar("public/privacidade.html", montar("src/privacidade.html"));

gravar("public/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${url}/</loc><lastmod>${cfg.atualizadoEm}</lastmod></url>
  <url><loc>${url}/privacidade</loc><lastmod>${cfg.privacidadeAtualizadaEm}</lastmod></url>
</urlset>
`);

// Buscadores e assistentes de IA: todos liberados. Os nomes ficam explícitos para facilitar um bloqueio futuro.
const bots = ["Googlebot", "Google-Extended", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "GPTBot", "Claude-SearchBot", "Claude-User", "ClaudeBot", "PerplexityBot", "Perplexity-User", "Applebot", "Applebot-Extended", "meta-externalagent", "CCBot"];
gravar("public/robots.txt", `User-agent: *\nAllow: /\n\n${bots.map((b) => `User-agent: ${b}`).join("\n")}\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`);

gravar("public/llms.txt", `# ${cfg.nomeSite}

> Guia informativo sobre os direitos do passageiro aéreo no Brasil, segundo o CDC, o Código Brasileiro de Aeronáutica e as normas da ANAC. Revisado em ${dataBr}.${adv.nome ? ` Autor: ${adv.nome}${adv.oab ? `, ${adv.oab}` : ""}.` : ""}

O conteúdo é geral e não substitui a análise de um caso concreto.

## Guia

${secoes.map((s) => `### [${s.titulo}](${url}/#${s.id})\n\n${s.resposta ?? "Definições dos termos mais usados."}`).join("\n\n")}

## Perguntas frequentes

${faq.map(([q, a]) => `### ${q}\n\n${a}`).join("\n\n")}
`);

const faltam = ["nome", "oab", "bio", "foto", "whatsapp"].filter((k) => !adv[k]);
console.log(`Gerado: ${secoes.length} seções, ${faq.length} perguntas, ${texto(html.replace(/<script[\s\S]*?<\/script>/g, "")).split(" ").length} palavras.`);
if (faltam.length) console.warn(`ANTES DE PUBLICAR, preencha em site.config.json: ${faltam.join(", ")}`);
