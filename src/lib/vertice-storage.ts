import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

function sanitizeFileName(name: string): string {
  return (name || "arquivo")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 80);
}

/**
 * Faz upload de foto de perfil (profissional ou criança) para o bucket público `vertice-avatars`.
 */
export async function uploadVerticeAvatar(
  pasta: "alunos" | "perfis",
  entityId: string,
  file: File
): Promise<{ publicUrl?: string; error?: string }> {
  const supabase = createVerticeBrowserClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${pasta}/${entityId}/${Date.now()}_${sanitizeFileName(file.name.replace(/\.[^.]+$/, ""))}.${ext}`;

  const { error } = await supabase.storage
    .from("vertice-avatars")
    .upload(path, file, { upsert: true, contentType: file.type || "image/jpeg" });

  if (error) {
    return {
      error:
        error.message.includes("Bucket not found") || error.message.includes("not found")
          ? "Bucket 'vertice-avatars' ainda não existe. Rode o SQL 08 no Supabase primeiro."
          : error.message,
    };
  }

  const { data } = supabase.storage.from("vertice-avatars").getPublicUrl(path);
  return { publicUrl: data.publicUrl };
}

/**
 * Faz upload de PDFs, fotos ou áudios (provas, atividades BNCC, laudos, pareceres, relatos e passeios)
 * para o bucket privado `vertice-documentos` (LGPD Art. 14).
 * Retorna o link autenticado `/api/arquivos?path=...`.
 */
export async function uploadVerticeDocumento(
  categoria: "atividades" | "provas" | "laudos" | "pareceres" | "relatos" | "audios",
  alunoId: string,
  file: File
): Promise<{ secureUrl?: string; storagePath?: string; error?: string }> {
  const supabase = createVerticeBrowserClient();
  const safeName = sanitizeFileName(file.name);
  const path = `${categoria}/${alunoId}/${Date.now()}_${safeName}`;

  const { error } = await supabase.storage
    .from("vertice-documentos")
    .upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });

  if (error) {
    return {
      error:
        error.message.includes("Bucket not found") || error.message.includes("not found")
          ? "Bucket 'vertice-documentos' ainda não existe. Rode o SQL 08 no Supabase primeiro."
          : error.message,
    };
  }

  return {
    storagePath: path,
    secureUrl: `/api/arquivos?path=${encodeURIComponent(path)}`,
  };
}
