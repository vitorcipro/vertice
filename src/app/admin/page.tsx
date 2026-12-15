import { redirect } from "next/navigation";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { AdminSecurityGate } from "@/components/admin/admin-security-gate";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";

export const dynamic = "force-dynamic";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdminSaasPage() {
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  const { data: adminRowRpc } = await supabase.rpc("vertice_meu_perfil_admin");
  const adminRow: any = adminRowRpc || null;

  if (!adminRow || !adminRow.id) {
    redirect("/ola");
  }

  await supabase
    .from("admin_usuarios")
    .update({ ultimo_acesso_em: new Date().toISOString() })
    .eq("id", user.id);

  const [
    metricasRes,
    clientesRes,
    faturasRes,
    planosRes,
    paramsRes,
    fornRes,
    despRes,
    telemetriaRes,
    adminsRes,
    auditRes,
    docsLegaisRes,
    cuponsRes,
    familiasRes,
    cuponsUsoRes,
  ] = await Promise.all([
    supabase.rpc("vertice_admin_metricas_uso"),
    supabase.rpc("vertice_admin_listar_clientes"),
    supabase.from("faturas_saas").select("*").order("vencimento", { ascending: false }).limit(250),
    supabase.from("planos_saas").select("*").order("valor_mensal_base", { ascending: true }),
    supabase.from("saas_parametros_fiscais").select("*").eq("id", 1).maybeSingle(),
    supabase.from("fornecedores_saas").select("*").order("razao_social", { ascending: true }),
    supabase.from("despesas_saas").select("*").order("vencimento", { ascending: true }).limit(300),
    supabase.from("telemetria_uso_ia").select("*").order("criado_em", { ascending: false }).limit(500),
    supabase.from("admin_usuarios").select("*").order("criado_em", { ascending: true }),
    supabase.from("admin_audit_logs").select("*").order("criado_em", { ascending: false }).limit(150),
    supabase.from("documentos_legais_saas").select("*").order("ordem", { ascending: true }),
    supabase.from("cupons_saas").select("*").order("criado_em", { ascending: false }),
    supabase.rpc("vertice_admin_listar_familias"),
    supabase.from("cupons_uso_usuario").select("*"),
  ]);

  return (
    <AdminSecurityGate
      adminId={adminRow.id}
      adminEmail={adminRow.email}
      adminNome={adminRow.nome_completo}
      adminCargo={adminRow.cargo}
      termoAdminAceitoInicial={Boolean(adminRow.termo_admin_aceito_em)}
      precisaTrocarSenhaInicial={Boolean(adminRow.precisa_trocar_senha)}
      mfaObrigatorio={Boolean(adminRow.mfa_obrigatorio)}
    >
      <AdminDashboardClient
        adminAtual={{
          id: adminRow.id,
          email: adminRow.email,
          nome_completo: adminRow.nome_completo,
          cargo: adminRow.cargo,
          nivel: adminRow.nivel,
        }}
        metricasUso={metricasRes.data || {}}
        clientesIniciais={Array.isArray(clientesRes.data) ? clientesRes.data : []}
        faturasIniciais={faturasRes.data || []}
        planosIniciais={planosRes.data || []}
        parametrosIniciais={paramsRes.data || null}
        fornecedoresIniciais={fornRes.data || []}
        despesasIniciais={despRes.data || []}
        telemetriaIaIniciais={telemetriaRes.data || []}
        adminsIniciais={adminsRes.data || []}
        auditLogsIniciais={auditRes.data || []}
        docsLegaisIniciais={docsLegaisRes.data || []}
        cuponsIniciais={cuponsRes.data || []}
        familiasIniciais={Array.isArray(familiasRes.data) ? familiasRes.data : []}
        cuponsUsoIniciais={cuponsUsoRes.data || []}
      />
    </AdminSecurityGate>
  );
}
