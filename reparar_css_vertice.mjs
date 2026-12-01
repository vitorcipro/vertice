// ============================================================================
// REPARADOR AUTOMÁTICO VÉRTICE — CORRIGE globals.css / PostCSS / Cache .next
// Como rodar no terminal do Cursor:
//   1) Pare o servidor com Ctrl + C
//   2) Rode: node reparar_css_vertice.mjs
//   3) Rode: npm run dev
// ============================================================================
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
console.log("\n=== DIAGNÓSTICO & REPARO AUTOMÁTICO VÉRTICE ===");
console.log("Pasta atual:", root);

if (!fs.existsSync(path.join(root, "package.json"))) {
  console.error("ERRO: Execute este script na pasta raiz do projeto (onde está o package.json).");
  process.exit(1);
}

// 1. Checar pacotes instalados em node_modules
const hasTailwindPostcss = fs.existsSync(path.join(root, "node_modules/@tailwindcss/postcss"));
const hasTailwind = fs.existsSync(path.join(root, "node_modules/tailwindcss"));
const hasTwAnimate = fs.existsSync(path.join(root, "node_modules/tw-animate-css"));
const hasShadcnPkg = fs.existsSync(path.join(root, "node_modules/shadcn"));

console.log("Pacotes em node_modules:");
console.log("  - tailwindcss:", hasTailwind ? "OK" : "FALTANDO");
console.log("  - @tailwindcss/postcss:", hasTailwindPostcss ? "OK" : "FALTANDO");
console.log("  - tw-animate-css:", hasTwAnimate ? "OK" : "NÃO INSTALADO");
console.log("  - shadcn:", hasShadcnPkg ? "OK" : "NÃO INSTALADO");

// 2. Garantir postcss.config.mjs válido para Tailwind v4
const postcssMjs = path.join(root, "postcss.config.mjs");
const postcssJs = path.join(root, "postcss.config.js");
const postcssCjs = path.join(root, "postcss.config.cjs");

if (!fs.existsSync(postcssMjs) && !fs.existsSync(postcssJs) && !fs.existsSync(postcssCjs)) {
  const defaultPostcss = `const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
`;
  fs.writeFileSync(postcssMjs, defaultPostcss, "utf8");
  console.log("✔ Criado postcss.config.mjs com @tailwindcss/postcss");
} else {
  const activePostcss = fs.existsSync(postcssMjs)
    ? postcssMjs
    : fs.existsSync(postcssJs)
    ? postcssJs
    : postcssCjs;
  const pContent = fs.readFileSync(activePostcss, "utf8");
  console.log("✔ PostCSS encontrado:", path.basename(activePostcss));
  if (!pContent.includes("@tailwindcss/postcss")) {
    console.log("⚠ AVISO: postcss config não continha @tailwindcss/postcss — restaurando...");
    fs.copyFileSync(activePostcss, activePostcss + ".bak");
    fs.writeFileSync(
      postcssMjs,
      `const config = {\n  plugins: {\n    "@tailwindcss/postcss": {},\n  },\n};\n\nexport default config;\n`,
      "utf8"
    );
    console.log("✔ postcss.config.mjs restaurado (backup salvo).");
  }
}

// 3. Limpar imports inexistentes em src/app/globals.css + checar chaves
const globalsPath = path.join(root, "src/app/globals.css");
if (!fs.existsSync(globalsPath)) {
  console.error("ERRO: src/app/globals.css não encontrado!");
  process.exit(1);
}

const originalCss = fs.readFileSync(globalsPath, "utf8");
fs.writeFileSync(globalsPath + ".bak", originalCss, "utf8");

const lines = originalCss.split(/\r?\n/);
const cleanedLines = [];
let removedCount = 0;

for (const line of lines) {
  const trimmed = line.trim();
  if (trimmed.includes('tw-animate-css') && !hasTwAnimate) {
    console.log("✔ Removido import ausente:", trimmed);
    removedCount++;
    continue;
  }
  if (trimmed.includes('shadcn/tailwind.css') && !hasShadcnPkg) {
    console.log("✔ Removido import ausente:", trimmed);
    removedCount++;
    continue;
  }
  cleanedLines.push(line);
}

let fixedCss = cleanedLines.join("\n");

// Checar balanceamento de chaves { } fora de comentários
const noComments = fixedCss.replace(/\/\*[\s\S]*?\*\//g, "");
const openBraces = (noComments.match(/\{/g) || []).length;
const closeBraces = (noComments.match(/\}/g) || []).length;
console.log(`Chaves em globals.css: { = ${openBraces}, } = ${closeBraces}`);
if (openBraces !== closeBraces) {
  console.log("⚠ ATENÇÃO: Chaves desbalanceadas detectadas em globals.css!");
  if (openBraces > closeBraces) {
    fixedCss += "\n" + "}\n".repeat(openBraces - closeBraces);
    console.log(`✔ Adicionada(s) ${openBraces - closeBraces} chave(s) de fechamento '}' no final.`);
  }
}

fs.writeFileSync(globalsPath, fixedCss, "utf8");
console.log(`✔ src/app/globals.css salvo (${removedCount} import(s) quebrado(s) removido(s); backup em globals.css.bak).`);

// 4. Restaurar next.config.ts limpo (original)
const nextConfigPath = path.join(root, "next.config.ts");
const cleanNextConfig = `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;
`;
fs.writeFileSync(nextConfigPath, cleanNextConfig, "utf8");
console.log("✔ next.config.ts restaurado para o formato original limpo.");

// 5. Limpar pasta .next (cache do Turbopack)
const nextDir = path.join(root, ".next");
if (fs.existsSync(nextDir)) {
  try {
    fs.rmSync(nextDir, { recursive: true, force: true });
    console.log("✔ Cache .next removido com sucesso.");
  } catch (err) {
    console.log("⚠ Não consegui apagar .next (provavelmente o npm run dev ainda está rodando). Pare com Ctrl+C e rode este script de novo.");
  }
}

console.log("\n==============================================================");
if (!hasTailwind || !hasTailwindPostcss) {
  console.log("AÇÃO NECESSÁRIA: Instale o Tailwind v4 antes de rodar o servidor:");
  console.log("  npm install -D tailwindcss @tailwindcss/postcss");
} else {
  console.log("TUDO REPARADO! Agora rode:");
  console.log("  npm run dev");
}
console.log("==============================================================\n");
