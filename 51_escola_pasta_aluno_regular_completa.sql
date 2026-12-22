-- ============================================================================
-- VÉRTICE LTDA — SCRIPT 51 (PASTA ESCOLAR COMPLETA DO ALUNO REGULAR — LDB/MEC)
--
-- Estrutura tudo o que uma instituição de ensino brasileira arquiva na
-- Pasta Individual / Prontuário de qualquer estudante (com ou sem PEI):
--   1) Ficha de Saúde Escolar, Emergência, Retirada e Autorizações (em `alunos`)
--   2) Documentos da Secretaria (`escola_aluno_documentos`)
--   3) Boletim & Histórico Escolar (`escola_boletim_notas`)
--   4) Provas, Trabalhos & Avaliações (`escola_provas_trabalhos`)
--   5) Frequência, Faltas, Atrasos & Atestados (`escola_frequencia_faltas`)
--   6) Ocorrências, Advertências, Elogios & Atas (`escola_ocorrencias_disciplinares`)
-- ============================================================================

-- 1. Campos de Ficha de Secretaria & Saúde Escolar em `alunos`
ALTER TABLE public.alunos
  ADD COLUMN IF NOT EXISTS alergias_restricoes TEXT,
  ADD COLUMN IF NOT EXISTS tipo_sanguineo TEXT,
  ADD COLUMN IF NOT EXISTS plano_saude TEXT,
  ADD COLUMN IF NOT EXISTS pessoas_autorizadas_retirada TEXT,
  ADD COLUMN IF NOT EXISTS autorizacao_uso_imagem BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS autorizacao_passeios BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS observacoes_secretaria TEXT;

-- 2. Documentos da Pasta Individual (Secretaria Escolar)
CREATE TABLE IF NOT EXISTS public.escola_aluno_documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  escola_id UUID,
  categoria TEXT NOT NULL DEFAULT 'outros',
  titulo TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'entregue'
    CHECK (status IN ('pendente', 'entregue', 'validado')),
  arquivo_url TEXT,
  observacoes TEXT DEFAULT '',
  criado_por UUID,
  criado_por_nome TEXT DEFAULT 'Secretaria Escolar',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_escola_aluno_docs_aluno
  ON public.escola_aluno_documentos(aluno_id);

-- 3. Boletim & Histórico Escolar (Notas por Bimestre, Recuperação, Faltas e Situação)
CREATE TABLE IF NOT EXISTS public.escola_boletim_notas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  escola_id UUID,
  ano_letivo INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now())::INTEGER,
  disciplina TEXT NOT NULL,
  nota_b1 NUMERIC(4,1),
  nota_b2 NUMERIC(4,1),
  nota_b3 NUMERIC(4,1),
  nota_b4 NUMERIC(4,1),
  recuperacao NUMERIC(4,1),
  media_final NUMERIC(4,1),
  faltas INTEGER NOT NULL DEFAULT 0,
  situacao TEXT NOT NULL DEFAULT 'cursando'
    CHECK (situacao IN ('cursando', 'aprovado', 'recuperacao', 'retido', 'conselho_classe')),
  parecer_descritivo TEXT DEFAULT '',
  atualizado_por UUID,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_escola_boletim_aluno_ano
  ON public.escola_boletim_notas(aluno_id, ano_letivo);

-- 4. Repositório de Provas Aplicadas, Trabalhos e Avaliações
CREATE TABLE IF NOT EXISTS public.escola_provas_trabalhos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  escola_id UUID,
  ano_letivo INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now())::INTEGER,
  bimestre TEXT NOT NULL DEFAULT '1º Bimestre',
  disciplina TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'prova'
    CHECK (tipo IN ('prova', 'trabalho', 'atividade_avaliativa', 'simulado', 'recuperacao', 'redacao')),
  titulo TEXT NOT NULL,
  data_aplicacao DATE NOT NULL DEFAULT CURRENT_DATE,
  nota NUMERIC(4,1),
  valor_maximo NUMERIC(4,1) NOT NULL DEFAULT 10.0,
  arquivo_url TEXT,
  observacoes TEXT DEFAULT '',
  criado_por UUID,
  criado_por_nome TEXT DEFAULT 'Docente',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_escola_provas_aluno
  ON public.escola_provas_trabalhos(aluno_id, data_aplicacao DESC);

-- 5. Frequência, Faltas, Atrasos, Saídas Antecipadas e Atestados
CREATE TABLE IF NOT EXISTS public.escola_frequencia_faltas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  escola_id UUID,
  data_registro DATE NOT NULL DEFAULT CURRENT_DATE,
  tipo TEXT NOT NULL DEFAULT 'falta'
    CHECK (tipo IN ('falta', 'falta_justificada', 'atraso', 'saida_antecipada')),
  aulas_perdidas INTEGER NOT NULL DEFAULT 1,
  motivo TEXT DEFAULT '',
  atestado_url TEXT,
  registrado_por UUID,
  registrado_por_nome TEXT DEFAULT 'Secretaria / Docente',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_escola_freq_aluno
  ON public.escola_frequencia_faltas(aluno_id, data_registro DESC);

-- 6. Ocorrências, Advertências, Suspensões, Elogios e Atas com Famílias
CREATE TABLE IF NOT EXISTS public.escola_ocorrencias_disciplinares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  escola_id UUID,
  data_ocorrencia DATE NOT NULL DEFAULT CURRENT_DATE,
  tipo TEXT NOT NULL DEFAULT 'ocorrencia'
    CHECK (tipo IN ('advertencia_verbal', 'advertencia_escrita', 'suspensao', 'ocorrencia', 'elogio', 'reuniao_pais', 'encaminhamento')),
  gravidade TEXT NOT NULL DEFAULT 'informativo'
    CHECK (gravidade IN ('positivo', 'informativo', 'atencao', 'grave')),
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  medida_adotada TEXT DEFAULT '',
  familia_ciente BOOLEAN NOT NULL DEFAULT false,
  familia_ciente_em TIMESTAMPTZ,
  anexo_url TEXT,
  registrado_por UUID,
  registrado_por_nome TEXT DEFAULT 'Coordenação / Direção',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_escola_ocorrencias_aluno
  ON public.escola_ocorrencias_disciplinares(aluno_id, data_ocorrencia DESC);

-- 7. RLS + Permissões para usuários autenticados
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'escola_aluno_documentos',
    'escola_boletim_notas',
    'escola_provas_trabalhos',
    'escola_frequencia_faltas',
    'escola_ocorrencias_disciplinares'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_auth_all', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
      t || '_auth_all',
      t
    );
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';

-- Conferência das 5 novas tabelas:
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'escola_aluno_documentos',
    'escola_boletim_notas',
    'escola_provas_trabalhos',
    'escola_frequencia_faltas',
    'escola_ocorrencias_disciplinares'
  )
ORDER BY table_name;
