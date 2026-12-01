// ============================================================================
// PATCH RÁPIDO VÉRTICE — ALTURA FIXA + SCROLL SUAVE NA CENTRAL DE AÇÃO RÁPIDA
// Mantém o título e as 4 abas fixos no topo e cria rolagem interna suave
// dimensionada para exibir exatamente os 3 cards de divergência sem quebrar o layout.
//
// Como rodar no terminal do Cursor:
//   node fix_central_scroll.mjs
// ============================================================================
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
if (!fs.existsSync(path.join(root, "package.json"))) {
  console.error("ERRO: Execute este script na pasta raiz do projeto (onde está o package.json).");
  process.exit(1);
}

// 1. Adicionar classe .vertice-scroll com barra lateral fina e suave em src/app/globals.css
const globalsPath = path.join(root, "src/app/globals.css");
if (fs.existsSync(globalsPath)) {
  let css = fs.readFileSync(globalsPath, "utf8");
  const scrollCss = `

/* Scrollbar interna suave — Central de Ação Rápida e listas Vértice */
.vertice-scroll {
  scrollbar-width: thin;
  scrollbar-color: rgba(80, 113, 123, 0.35) transparent;
  scroll-behavior: smooth;
}
.vertice-scroll::-webkit-scrollbar {
  width: 6px;
}
.vertice-scroll::-webkit-scrollbar-track {
  background: transparent;
  border-radius: 9999px;
}
.vertice-scroll::-webkit-scrollbar-thumb {
  background-color: rgba(80, 113, 123, 0.32);
  border-radius: 9999px;
  transition: background-color 0.2s ease;
}
.vertice-scroll:hover::-webkit-scrollbar-thumb {
  background-color: rgba(80, 113, 123, 0.6);
}
`;

  if (!css.includes(".vertice-scroll")) {
    fs.appendFileSync(globalsPath, scrollCss, "utf8");
    console.log("✔ Estilo de rolagem suave (.vertice-scroll) adicionado em src/app/globals.css");
  } else {
    console.log("ℹ Classe .vertice-scroll já existe em src/app/globals.css");
  }
}

// 2. Envolver o conteúdo das 4 abas da Central de Ação Rápida num container de altura fixa + scroll interno
const dashPath = path.join(root, "src/components/profissional/dashboard-interactive.tsx");
if (!fs.existsSync(dashPath)) {
  console.error("ERRO: Arquivo não encontrado:", dashPath);
  process.exit(1);
}

let code = fs.readFileSync(dashPath, "utf8");

if (code.includes("vertice-scroll h-[492px]")) {
  console.log("ℹ A altura fixa com rolagem suave já está aplicada na Central de Ação Rápida!");
  process.exit(0);
}

// Encontrar o início do conteúdo das abas (logo antes de {/* ABA 1: DIVERGÊNCIAS)
const startMarker = '{/* ABA 1: DIVERGÊNCIAS -> CLICÁVEL PARA O PERFIL NA ABA DE RELATOS */}';
const endMarker = '          </section>\n\n          {/* PROGRESSO DAS CRIANÇAS';

// Fallback caso quebras de linha sejam CRLF (\r\n)
const isCRLF = code.includes("\r\n");
const normCode = code.replace(/\r\n/g, "\n");

const startIdx = normCode.indexOf(startMarker);
const endIdx = normCode.indexOf(endMarker);

if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
  console.error("ERRO: Não foi possível localizar os marcadores da Central de Ação Rápida em dashboard-interactive.tsx.");
  process.exit(1);
}

const before = normCode.slice(0, startIdx);
const tabsContent = normCode.slice(startIdx, endIdx).trimEnd();
const after = normCode.slice(endIdx);

// Mantém a seção como flex-col e trava a área dos cards em h-[492px] (cabe 3 cards de divergência + respiro pro hover)
let updatedBefore = before.replace(
  '<section className="rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-5 shadow-xs">',
  '<section className="flex flex-col rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-5 shadow-xs">'
);

const wrappedTabs = `<div className="vertice-scroll h-[492px] overflow-y-auto pr-2 pt-1 pb-2">\n            ${tabsContent}\n            </div>\n`;

let finalCode = updatedBefore + wrappedTabs + after;
if (isCRLF) {
  finalCode = finalCode.replace(/\n/g, "\r\n");
}

fs.writeFileSync(dashPath, finalCode, "utf8");
console.log("✔ Altura fixa (h-[492px]) + rolagem interna suave aplicada na Central de Ação Rápida!");
console.log("\nPronto! Dê F5 em http://localhost:3000/profissional/dashboard e clique na aba 'Relatos (15)' para testar a rolagem suave.");
