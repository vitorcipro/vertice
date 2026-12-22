/* eslint-disable @typescript-eslint/no-explicit-any */

export type TipoDocumentoEscolar =
  | "declaracao_matricula"
  | "atestado_frequencia"
  | "historico_escolar"
  | "atestado_beneficio_social"
  | "informe_rendimentos_ir";

export function gerarCodigoAutenticidadeDocumento(): string {
  const ano = new Date().getFullYear();
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let p1 = "";
  let p2 = "";
  for (let i = 0; i < 4; i++) {
    p1 += chars[Math.floor(Math.random() * chars.length)];
    p2 += chars[Math.floor(Math.random() * chars.length)];
  }
  return `VRT-DOC-${ano}-${p1}${p2}`;
}

export function rotuloTipoDocumento(tipo: string): string {
  switch (tipo) {
    case "declaracao_matricula":
      return "Declaração de Matrícula";
    case "atestado_frequencia":
      return "Atestado de Frequência Escolar";
    case "historico_escolar":
      return "Histórico Escolar Simplificado";
    case "atestado_beneficio_social":
      return "Atestado de Frequência p/ Benefícios Sociais";
    case "informe_rendimentos_ir":
      return "Informe Anual de Pagamentos (Imposto de Renda)";
    default:
      return "Documento Escolar Oficial";
  }
}

function esc(str: any): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDataPtBr(iso?: string | null): string {
  if (!iso) return new Date().toLocaleDateString("pt-BR");
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("pt-BR");
}

function formatMoeda(v: number): string {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function abrirPdfDocumentoEscolar(params: {
  codigoAutenticidade: string;
  tipoDocumento: TipoDocumentoEscolar;
  titulo: string;
  escola: any;
  aluno: any;
  anoLetivo: number;
  emitidoPorNome: string;
  emitidoEmIso?: string;
  frequenciaInfo?: {
    totalRegistros: number;
    presencas: number;
    faltasNaoJustificadas: number;
    faltasJustificadas: number;
    percentualPresenca: number;
  };
  boletimLinhas?: any[];
  pagamentosIr?: {
    anoCalendario: number;
    responsavelNome: string;
    responsavelCpf?: string;
    parcelas: Array<{ competencia: string; descricao: string; pago_em?: string; valor: number }>;
    totalPago: number;
  };
  nisBeneficio?: string;
  observacaoExtra?: string;
}) {
  if (typeof window === "undefined") return;
  const win = window.open("", "_blank", "width=880,height=980");
  if (!win) {
    alert("Permita pop-ups no navegador para visualizar e imprimir o PDF oficial.");
    return;
  }

  const origin = window.location.origin;
  const urlValidacao = `${origin}/validar-documento/${encodeURIComponent(
    params.codigoAutenticidade
  )}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&margin=4&data=${encodeURIComponent(
    urlValidacao
  )}`;

  const escNome = params.escola?.nome || "Unidade Escolar Vértice";
  const escRazao = params.escola?.razao_social || escNome;
  const escCnpj = params.escola?.cnpj || "Não informado";
  const escInep = params.escola?.codigo_inep || "";
  const escEnd = [
    params.escola?.endereco,
    params.escola?.numero,
    params.escola?.bairro,
    params.escola?.cidade ? `${params.escola.cidade}/${params.escola?.uf || "SP"}` : "",
  ]
    .filter(Boolean)
    .join(", ");
  const escPortaria = params.escola?.ato_autorizacao_numero
    ? `Autorização: ${params.escola.ato_autorizacao_numero}${
        params.escola?.ato_autorizacao_orgao ? ` (${params.escola.ato_autorizacao_orgao})` : ""
      }`
    : "";

  const alNome = params.aluno?.nome || "Estudante";
  const alRa = params.aluno?.ra_matricula || "Em registro";
  const alTurma = params.aluno?.ano_escolar || "Turma regular";
  const alNasc = params.aluno?.data_nascimento
    ? formatDataPtBr(params.aluno.data_nascimento)
    : "Não informada";
  const alResp = params.aluno?.responsavel_1 || "Responsável Legal";
  const dataEmissao = formatDataPtBr(params.emitidoEmIso);

  let corpoHtml = "";

  if (params.tipoDocumento === "declaracao_matricula") {
    corpoHtml = `
      <p class="corpo">
        Declaramos, para os devidos fins, que o(a) estudante <strong>${esc(alNome)}</strong>,
        nascido(a) em <strong>${esc(alNasc)}</strong>, portador(a) do Registro Escolar (RA)
        <strong>${esc(alRa)}</strong>, sob responsabilidade legal de <strong>${esc(alResp)}</strong>,
        encontra-se regularmente matriculado(a) nesta instituição de ensino no ano letivo de
        <strong>${params.anoLetivo}</strong>, cursando a turma <strong>${esc(alTurma)}</strong>.
      </p>
      <p class="corpo">
        A presente declaração é emitida eletronicamente pela Secretaria Escolar e possui validade
        mediante conferência do código de autenticidade e QR Code ao final deste documento.
      </p>
    `;
  } else if (
    params.tipoDocumento === "atestado_frequencia" ||
    params.tipoDocumento === "atestado_beneficio_social"
  ) {
    const f = params.frequenciaInfo || {
      totalRegistros: 0,
      presencas: 0,
      faltasNaoJustificadas: 0,
      faltasJustificadas: 0,
      percentualPresenca: 100,
    };
    const ehSocial = params.tipoDocumento === "atestado_beneficio_social";
    corpoHtml = `
      <p class="corpo">
        Atestamos, para os devidos fins${
          ehSocial
            ? " de comprovação junto a <strong>Programas Governamentais e Benefícios Sociais (CadÚnico / Bolsa Família / Pé-de-Meia)</strong>"
            : ""
        }, que o(a) estudante <strong>${esc(alNome)}</strong>, RA <strong>${esc(alRa)}</strong>,
        regularmente matriculado(a) na turma <strong>${esc(alTurma)}</strong> no ano letivo de
        <strong>${params.anoLetivo}</strong>, apresenta o seguinte demonstrativo de frequência escolar até a presente data:
      </p>
      <div class="kpi-grid">
        <div class="kpi"><span>Frequência Apurada</span><strong>${f.percentualPresenca}%</strong></div>
        <div class="kpi"><span>Faltas Não Justificadas</span><strong>${f.faltasNaoJustificadas}</strong></div>
        <div class="kpi"><span>Faltas Justificadas</span><strong>${f.faltasJustificadas}</strong></div>
        <div class="kpi"><span>Situação LDB (Mín. 75%)</span><strong>${
          f.percentualPresenca >= 75 ? "REGULAR" : "EM ATENÇÃO"
        }</strong></div>
      </div>
      ${
        ehSocial && params.nisBeneficio
          ? `<p class="corpo"><strong>NIS / Identificação Social informada:</strong> ${esc(
              params.nisBeneficio
            )}</p>`
          : ""
      }
    `;
  } else if (params.tipoDocumento === "historico_escolar") {
    const linhas = params.boletimLinhas || [];
    const trs =
      linhas.length > 0
        ? linhas
            .map(
              (n: any) => `
          <tr>
            <td><strong>${esc(n.disciplina)}</strong></td>
            <td class="c">${n.nota_b1 ?? "—"}</td>
            <td class="c">${n.nota_b2 ?? "—"}</td>
            <td class="c">${n.nota_b3 ?? "—"}</td>
            <td class="c">${n.nota_b4 ?? "—"}</td>
            <td class="c"><strong>${n.media_final ?? "—"}</strong></td>
            <td class="c">${esc(n.mencao_final || "—")}</td>
            <td class="c">${esc(n.situacao || "Cursando")}</td>
          </tr>`
            )
            .join("")
        : `<tr><td colspan="8" class="c">Nenhum registro numérico consolidado para ${params.anoLetivo}.</td></tr>`;

    corpoHtml = `
      <p class="corpo">
        Certificamos o aproveitamento escolar de <strong>${esc(alNome)}</strong>, RA
        <strong>${esc(alRa)}</strong>, na turma <strong>${esc(alTurma)}</strong>, referente ao
        ano letivo de <strong>${params.anoLetivo}</strong>:
      </p>
      <table class="tbl">
        <thead>
          <tr>
            <th>Disciplina</th>
            <th class="c">1º Per.</th>
            <th class="c">2º Per.</th>
            <th class="c">3º Per.</th>
            <th class="c">4º Per.</th>
            <th class="c">Média</th>
            <th class="c">Menção</th>
            <th class="c">Situação</th>
          </tr>
        </thead>
        <tbody>${trs}</tbody>
      </table>
    `;
  } else if (params.tipoDocumento === "informe_rendimentos_ir") {
    const ir = params.pagamentosIr;
    const parcelas = ir?.parcelas || [];
    const trs =
      parcelas.length > 0
        ? parcelas
            .map(
              (p) => `
          <tr>
            <td>${esc(p.competencia)}</td>
            <td>${esc(p.descricao)}</td>
            <td class="c">${p.pago_em ? formatDataPtBr(p.pago_em) : "Quitado"}</td>
            <td class="r"><strong>${formatMoeda(p.valor)}</strong></td>
          </tr>`
            )
            .join("")
        : `<tr><td colspan="4" class="c">Nenhum pagamento quitado localizado neste ano-calendário.</td></tr>`;

    corpoHtml = `
      <p class="corpo">
        Declaramos, para fins de comprovação junto à <strong>Receita Federal do Brasil (Declaração de Imposto de Renda Pessoa Física — Despesas com Instrução)</strong>,
        que <strong>${esc(ir?.responsavelNome || alResp)}</strong>${
          ir?.responsavelCpf ? `, CPF <strong>${esc(ir.responsavelCpf)}</strong>,` : ""
        } efetuou a esta instituição de ensino (<strong>${esc(escRazao)}</strong>, CNPJ
        <strong>${esc(escCnpj)}</strong>) os pagamentos abaixo discriminados referentes ao(à) dependente/estudante
        <strong>${esc(alNome)}</strong> (RA ${esc(alRa)}), no ano-calendário de
        <strong>${ir?.anoCalendario || params.anoLetivo}</strong>:
      </p>
      <table class="tbl">
        <thead>
          <tr>
            <th>Competência</th>
            <th>Descrição</th>
            <th class="c">Data Quitação</th>
            <th class="r">Valor Pago</th>
          </tr>
        </thead>
        <tbody>
          ${trs}
          <tr class="total-row">
            <td colspan="3"><strong>TOTAL PAGO NO ANO-CALENDÁRIO ${ir?.anoCalendario || params.anoLetivo}</strong></td>
            <td class="r"><strong>${formatMoeda(ir?.totalPago || 0)}</strong></td>
          </tr>
        </tbody>
      </table>
    `;
  }

  const obsHtml = params.observacaoExtra?.trim()
    ? `<div class="obs"><strong>Observações da Secretaria:</strong> ${esc(params.observacaoExtra.trim())}</div>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${esc(params.titulo)} — ${esc(alNome)}</title>
  <style>
    @page { size: A4; margin: 16mm 18mm 16mm 18mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; line-height: 1.55; margin: 0; padding: 0; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2.5px solid #1B3A36; padding-bottom: 10px; margin-bottom: 18px; }
    .esc-nome { font-size: 17px; font-weight: 800; color: #1B3A36; }
    .esc-meta { font-size: 10.5px; color: #475569; margin-top: 2px; line-height: 1.4; }
    .selo { background: #ecfdf5; color: #065f46; border: 1px solid #6ee7b7; border-radius: 99px; font-size: 9.5px; font-weight: 800; padding: 4px 10px; text-transform: uppercase; white-space: nowrap; }
    h1 { text-align: center; font-size: 16px; text-transform: uppercase; letter-spacing: 0.6px; color: #1B3A36; margin: 14px 0 18px 0; }
    .corpo { font-size: 12.5px; text-align: justify; margin: 0 0 13px 0; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 16px 0; }
    .kpi { border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 8px; padding: 9px; text-align: center; }
    .kpi span { display: block; font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi strong { display: block; font-size: 15px; color: #1B3A36; margin-top: 3px; }
    .tbl { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 11px; }
    .tbl th, .tbl td { border: 1px solid #cbd5e1; padding: 6px 8px; }
    .tbl th { background: #f1f5f9; color: #1B3A36; font-weight: 800; text-align: left; }
    .tbl .c { text-align: center; }
    .tbl .r { text-align: right; }
    .total-row td { background: #ecfdf5; color: #065f46; font-size: 12px; }
    .obs { background: #f8fafc; border-left: 3px solid #2D6A4F; padding: 9px 12px; font-size: 11px; margin: 14px 0; }
    .data-local { text-align: right; font-size: 12px; margin-top: 24px; }
    .assinatura { margin-top: 34px; text-align: center; font-size: 11.5px; }
    .linha { width: 290px; border-top: 1px solid #475569; margin: 0 auto 5px auto; }
    .auth-box { margin-top: 28px; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 14px; background: #f8fafc; page-break-inside: avoid; }
    .auth-info { font-size: 10px; color: #334155; line-height: 1.45; }
    .auth-code { display: inline-block; font-family: Consolas, monospace; font-size: 12px; font-weight: 800; color: #1F3F7A; background: #EAF2FB; border: 1px solid #93c5fd; padding: 2px 8px; border-radius: 6px; margin: 4px 0; }
    .qr { width: 88px; height: 88px; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; padding: 3px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="esc-nome">${esc(escNome)}</div>
      <div class="esc-meta">
        ${esc(escRazao)} • CNPJ: ${esc(escCnpj)}${escInep ? ` • INEP: ${esc(escInep)}` : ""}<br />
        ${escEnd ? `${esc(escEnd)}<br />` : ""}
        ${escPortaria ? `${esc(escPortaria)}` : ""}
      </div>
    </div>
    <span class="selo">Secretaria Digital</span>
  </div>

  <h1>${esc(params.titulo)}</h1>
  ${corpoHtml}
  ${obsHtml}

  <div class="data-local">
    ${esc(params.escola?.cidade || "Jundiaí")}/${esc(params.escola?.uf || "SP")}, ${esc(dataEmissao)}.
  </div>

  <div class="assinatura">
    <div class="linha"></div>
    <strong>${esc(params.emitidoPorNome)}</strong><br />
    Secretaria / Direção Escolar • ${esc(escNome)}
  </div>

  <div class="auth-box">
    <div class="auth-info">
      <strong>VERIFICAÇÃO DE AUTENTICIDADE DIGITAL (VÉRTICE ESCOLAR)</strong><br />
      Código de Autenticidade: <span class="auth-code">${esc(params.codigoAutenticidade)}</span><br />
      Para confirmar a veracidade deste documento, aponte a câmera para o QR Code ao lado ou acesse:<br />
      <span style="color:#1F3F7A;font-family:Consolas,monospace;">${esc(urlValidacao)}</span>
    </div>
    <img class="qr" src="${esc(qrUrl)}" alt="QR Code de Autenticidade" />
  </div>

  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 350); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
