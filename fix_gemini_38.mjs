// Atualiza o Agente IA Vértice para gemini-3.8-flash (com fallback para gemini-3.5-flash-lite)
// Como rodar no terminal do Cursor: node fix_gemini_38.mjs
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

// 1. Atualizar src/app/api/agent/route.ts
const routePath = path.join(root, "src/app/api/agent/route.ts");
if (!fs.existsSync(routePath)) {
  console.error("Arquivo não encontrado:", routePath);
  process.exit(1);
}

let routeCode = fs.readFileSync(routePath, "utf8");

const oldCallRegex = /const response = await ai\.models\.generateContent\(\{[\s\S]*?\}\);/;
const newCall = `const modelsToTry = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastErr: unknown = null;

    for (const modelName of modelsToTry) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: message,
          config: {
            systemInstruction,
          },
        });
        break;
      } catch (e) {
        lastErr = e;
      }
    }

    if (!response) {
      throw lastErr || new Error("Nenhum modelo Gemini disponível respondeu.");
    }`;

if (!oldCallRegex.test(routeCode)) {
  console.error("Não encontrei o bloco generateContent em route.ts para substituir.");
  process.exit(1);
}

routeCode = routeCode.replace(oldCallRegex, newCall);
fs.writeFileSync(routePath, routeCode, "utf8");
console.log("✔ Atualizado:", "src/app/api/agent/route.ts (gemini-3.8-flash + fallback 3.5-flash-lite, sem temperature depreciada)");

// 2. Atualizar rótulo visual no card do Dashboard
const dashPath = path.join(root, "src/components/profissional/dashboard-interactive.tsx");
if (fs.existsSync(dashPath)) {
  let dashCode = fs.readFileSync(dashPath, "utf8");
  dashCode = dashCode.replace("Gemini 2.5 Flash", "Gemini 3.8 Flash");
  fs.writeFileSync(dashPath, dashCode, "utf8");
  console.log("✔ Atualizado:", "src/components/profissional/dashboard-interactive.tsx");
}

console.log("\nPronto! Recarregue o navegador (F5) e teste o Assistente IA agora.");
