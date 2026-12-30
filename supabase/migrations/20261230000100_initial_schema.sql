BEGIN;

-- ==========================================
-- 1. CADASTRO DE FUNCIONÁRIOS
-- ==========================================

CREATE TABLE public.employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name TEXT NOT NULL
        CHECK (length(btrim(name)) > 0),

    receives_vt BOOLEAN NOT NULL DEFAULT TRUE,

    default_amount NUMERIC(10,2)
        CHECK (default_amount >= 0),

    active BOOLEAN NOT NULL DEFAULT TRUE,

    needs_default_review BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ==========================================
-- 2. COMPETÊNCIAS
-- ==========================================

CREATE TABLE public.competencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    month INTEGER NOT NULL
        CHECK (month BETWEEN 1 AND 12),

    year INTEGER NOT NULL
        CHECK (year BETWEEN 1900 AND 9999),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT unique_competency
        UNIQUE (month, year)
);


-- ==========================================
-- 3. LANÇAMENTOS MENSAIS
-- ==========================================

CREATE TABLE public.monthly_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    competency_id UUID NOT NULL
        REFERENCES public.competencies(id)
        ON DELETE CASCADE,

    employee_id UUID NOT NULL
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    amount NUMERIC(10,2)
        CHECK (amount >= 0),

    status TEXT,

    removed BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT unique_monthly_employee
        UNIQUE (competency_id, employee_id)
);


-- ==========================================
-- 4. OPÇÕES DE SITUAÇÃO
-- ==========================================

CREATE TABLE public.status_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    label TEXT NOT NULL UNIQUE,

    active BOOLEAN NOT NULL DEFAULT TRUE,

    sort_order INTEGER NOT NULL DEFAULT 0
);


-- ==========================================
-- 5. CONFIGURAÇÕES DA EMPRESA
-- ==========================================

CREATE TABLE public.settings (
    id INTEGER PRIMARY KEY DEFAULT 1
        CHECK (id = 1),

    company_name TEXT NOT NULL
        CHECK (length(btrim(company_name)) > 0)
);


-- ==========================================
-- 6. ÍNDICES
-- ==========================================

CREATE INDEX idx_monthly_entries_employee
    ON public.monthly_entries(employee_id);


-- ==========================================
-- 7. ATUALIZAÇÃO AUTOMÁTICA DE UPDATED_AT
-- ==========================================

CREATE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := now();

    RETURN NEW;
END;
$$;


CREATE TRIGGER employees_updated_at
BEFORE UPDATE ON public.employees
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


CREATE TRIGGER monthly_entries_updated_at
BEFORE UPDATE ON public.monthly_entries
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


REVOKE EXECUTE ON FUNCTION public.set_updated_at()
FROM PUBLIC, anon, authenticated;


-- ==========================================
-- 8. DADOS INICIAIS
-- ==========================================

INSERT INTO public.status_options
    (label, active, sort_order)
VALUES
    ('', TRUE, 0),
    ('Férias', TRUE, 1),
    ('Atestado', TRUE, 2),
    ('Afastada', TRUE, 3),
    ('Internação', TRUE, 4);


INSERT INTO public.settings (id, company_name)
VALUES (
    1,
    'Orlando Correa de Souza e Cia Ltda.'
);


-- ==========================================
-- 9. ATIVAR ROW LEVEL SECURITY
-- ==========================================

ALTER TABLE public.employees
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.competencies
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.monthly_entries
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.status_options
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.settings
    ENABLE ROW LEVEL SECURITY;


-- ==========================================
-- 10. REMOVER PERMISSÕES AUTOMÁTICAS
-- ==========================================

REVOKE ALL PRIVILEGES ON TABLE
    public.employees,
    public.competencies,
    public.monthly_entries,
    public.status_options,
    public.settings
FROM PUBLIC, anon, authenticated;


GRANT USAGE ON SCHEMA public
TO authenticated;


-- ==========================================
-- 11. PERMISSÕES DOS USUÁRIOS AUTENTICADOS
-- ==========================================

-- Funcionários: leitura, cadastro e edição.
-- Não permite exclusão definitiva.

GRANT SELECT, INSERT
ON public.employees
TO authenticated;

GRANT UPDATE (
    name,
    receives_vt,
    default_amount,
    active,
    needs_default_review
)
ON public.employees
TO authenticated;


-- Competências: leitura, criação e exclusão.

GRANT SELECT, INSERT, DELETE
ON public.competencies
TO authenticated;


-- Lançamentos: leitura, criação e edição.
-- Remoção ocorre por meio do campo removed.

GRANT SELECT, INSERT
ON public.monthly_entries
TO authenticated;

GRANT UPDATE (
    amount,
    status,
    removed
)
ON public.monthly_entries
TO authenticated;


-- Situações: leitura, cadastro e edição.

GRANT SELECT, INSERT
ON public.status_options
TO authenticated;

GRANT UPDATE (
    label,
    active,
    sort_order
)
ON public.status_options
TO authenticated;


-- Configurações: leitura e alteração da empresa.

GRANT SELECT
ON public.settings
TO authenticated;

GRANT UPDATE (company_name)
ON public.settings
TO authenticated;


-- ==========================================
-- 12. POLÍTICAS DE SEGURANÇA RLS
-- ==========================================

CREATE POLICY employees_authenticated
ON public.employees
FOR ALL
TO authenticated
USING (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
)
WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
);


CREATE POLICY competencies_authenticated
ON public.competencies
FOR ALL
TO authenticated
USING (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
)
WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
);


CREATE POLICY monthly_entries_authenticated
ON public.monthly_entries
FOR ALL
TO authenticated
USING (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
)
WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
);


CREATE POLICY status_options_authenticated
ON public.status_options
FOR ALL
TO authenticated
USING (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
)
WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
);


CREATE POLICY settings_authenticated
ON public.settings
FOR ALL
TO authenticated
USING (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
)
WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
);

COMMIT;